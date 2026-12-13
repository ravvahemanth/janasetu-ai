import asyncio
from datetime import datetime, timezone
from typing import List, Optional
import uuid

import fitz  # PyMuPDF
from fastapi import APIRouter, File, Form, Header, HTTPException, Query, UploadFile, status

from app.core.config import get_settings
from app.core.security import (
    detect_file_type,
    log_privacy_safe_event,
    require_owned_document,
    sanitize_filename,
    validate_upload_size,
)
from app.schemas.document import (
    DocumentCompareRequest,
    DocumentCompareResponse,
    DocumentDetail,
    DocumentPage,
    DocumentSearchRequest,
    DocumentSearchResult,
    DocumentSummaryItem,
    DocumentUploadResponse,
)
from app.services.ai_service import AIConfigurationError, AIServiceError, gemini_service
from app.services.compare_service import compare_documents
from app.services.ocr_service import ocr_service
from app.services.pdf_service import (
    classify_document_heuristic,
    detect_script_language,
    extract_image_page,
    extract_pdf_pages,
    render_preview_data_url,
    split_into_paragraphs,
)
from app.services.sample_docs import get_sample_pages_override, get_sample_pdf_bytes
from app.services.store import StoredDocument, store

router = APIRouter(prefix="/documents", tags=["Documents"])


async def _ingest_document(
    filename: str,
    content: bytes,
    session_id: str,
    consent_given: bool,
    is_sample: bool = False,
    override_pages: Optional[List[DocumentPage]] = None,
) -> StoredDocument:
    settings = get_settings()
    safe_name = sanitize_filename(filename)
    validate_upload_size(len(content), settings.max_upload_bytes, settings.max_upload_size_mb)
    file_type, mime_type = detect_file_type(safe_name, content)

    if override_pages is not None:
        pages, warnings = override_pages, []
    else:
        try:
            if file_type == "pdf":
                pages, warnings = await asyncio.to_thread(extract_pdf_pages, content)
            else:
                pages, warnings = await asyncio.to_thread(extract_image_page, content)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Could not read document content: {exc}",
            ) from exc

    full_text = "\n\n".join(p.text for p in pages if p.text.strip())
    if not full_text.strip() and not ocr_service.is_available():
        warnings.append(
            "No readable text could be extracted yet. If this is a scanned document, "
            "install Tesseract OCR and set TESSERACT_CMD in backend/.env."
        )

    doc = StoredDocument(
        doc_id=str(uuid.uuid4()),
        session_id=session_id,
        filename=safe_name,
        file_type=file_type,
        mime_type=mime_type,
        raw_bytes=content,
        pages=pages,
        document_type=classify_document_heuristic(full_text, safe_name),
        detected_language=detect_script_language(full_text),
        extraction_warnings=warnings,
        created_at=datetime.now(timezone.utc),
        consent_given=consent_given,
        is_sample=is_sample,
    )

    # Optional dense embeddings if Gemini is configured (fast, graceful fallback to BM25)
    if gemini_service.is_configured() and doc.index.chunks and len(doc.index.chunks) <= 80:
        chunk_texts = [c.text for c in doc.index.chunks]
        embeddings = await gemini_service.embed_texts(chunk_texts)
        if embeddings:
            doc.index.set_embeddings(embeddings)

    store.save_document(doc)
    log_privacy_safe_event(
        "document_uploaded",
        doc_id=doc.doc_id,
        file_type=file_type,
        page_count=len(pages),
        char_count=doc.char_count,
        is_sample=is_sample,
    )
    return doc


@router.post("/upload", response_model=DocumentUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    consent: bool = Form(default=False),
    x_session_id: Optional[str] = Header(default="default-session"),
):
    if not consent:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please confirm consent to process this document temporarily in memory.",
        )

    content = await file.read()
    session_id = (x_session_id or "default-session").strip()[:80]
    doc = await _ingest_document(
        filename=file.filename or "uploaded_document",
        content=content,
        session_id=session_id,
        consent_given=True,
    )
    return DocumentUploadResponse(
        document=doc.to_summary(),
        message=f"Uploaded and extracted {len(doc.pages)} page(s) securely.",
    )


@router.post("/upload-pages", response_model=DocumentUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_scanned_pages(
    files: List[UploadFile] = File(...),
    consent: bool = Form(default=False),
    title: str = Form(default="Scanned_Document"),
    x_session_id: Optional[str] = Header(default="default-session"),
):
    """Bundle one or more camera-captured images into a single ordered multi-page PDF and run OCR."""
    if not consent:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please confirm consent to process this document temporarily in memory.",
        )
    if not files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please capture or select at least one page image.",
        )

    settings = get_settings()
    if len(files) > settings.max_pages:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"A maximum of {settings.max_pages} scanned pages can be uploaded at once.",
        )

    total_bytes = 0
    bundled_pdf = fitz.open()
    try:
        for idx, upload in enumerate(files, start=1):
            raw = await upload.read()
            total_bytes += len(raw)
            validate_upload_size(total_bytes, settings.max_upload_bytes, settings.max_upload_size_mb)
            file_type, _ = detect_file_type(upload.filename or f"page_{idx}.jpg", raw)
            if file_type != "image":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Scanned page {idx} must be a JPG or PNG image.",
                )
            img_doc = fitz.open(stream=raw, filetype="png" if raw.startswith(b"\x89PNG") else "jpeg")
            try:
                rect = img_doc[0].rect
                pdf_page = bundled_pdf.new_page(width=rect.width, height=rect.height)
                pdf_page.insert_image(rect, stream=raw)
            finally:
                img_doc.close()

        pdf_bytes = bundled_pdf.tobytes()
    finally:
        bundled_pdf.close()

    safe_title = sanitize_filename(title).rsplit(".", 1)[0] or "Scanned_Document"
    session_id = (x_session_id or "default-session").strip()[:80]
    doc = await _ingest_document(
        filename=f"{safe_title}_{len(files)}p.pdf",
        content=pdf_bytes,
        session_id=session_id,
        consent_given=True,
    )
    return DocumentUploadResponse(
        document=doc.to_summary(),
        message=f"Scanned and processed {len(doc.pages)} page(s) securely.",
    )


@router.post("/load-sample", response_model=DocumentUploadResponse)
async def load_sample_document(
    variant: str = Query(default="v1", pattern="^(v1|v2|rental|trilingual)$"),
    x_session_id: Optional[str] = Header(default="default-session"),
):
    filename, content = get_sample_pdf_bytes(variant)
    override_texts = get_sample_pages_override(variant)
    override_pages = None
    if override_texts:
        override_pages = [
            DocumentPage(
                page_number=idx,
                text=page_text,
                paragraphs=split_into_paragraphs(page_text),
                extraction_method="pdf_text",
                status="completed",
                char_count=len(page_text),
            )
            for idx, page_text in enumerate(override_texts, start=1)
        ]

    session_id = (x_session_id or "default-session").strip()[:80]
    doc = await _ingest_document(
        filename=filename,
        content=content,
        session_id=session_id,
        consent_given=True,
        is_sample=True,
        override_pages=override_pages,
    )
    label_map = {
        "v1": "Tribal Scholarship Notice (v1)",
        "v2": "Revised Scholarship Notice (v2)",
        "rental": "Residential Rental Agreement",
        "trilingual": "Trilingual Welfare Notice (EN/TE/HI)",
    }
    return DocumentUploadResponse(
        document=doc.to_summary(),
        message=f"Loaded sample document ({label_map.get(variant, variant)}) for demonstration.",
    )


@router.get("/ocr-status")
async def get_ocr_status():
    """Return actual detected Tesseract OCR availability, version, and language packs."""
    return ocr_service.get_status_dict()


def _require_owned_document(doc_id: str, x_session_id: Optional[str]) -> StoredDocument:
    """Delegate to the shared strict X-Session-Id ownership helper."""
    return require_owned_document(doc_id, x_session_id)


@router.get("", response_model=List[DocumentSummaryItem])
async def list_documents(x_session_id: Optional[str] = Header(default=None)):
    return store.list_documents(session_id=x_session_id)


@router.get("/{doc_id}", response_model=DocumentDetail)
async def get_document(doc_id: str, x_session_id: Optional[str] = Header(default=None)):
    doc = _require_owned_document(doc_id, x_session_id)
    return doc.to_detail()


@router.get("/{doc_id}/preview")
async def get_document_preview(
    doc_id: str,
    page: int = Query(default=1, ge=1),
    x_session_id: Optional[str] = Header(default=None),
):
    doc = _require_owned_document(doc_id, x_session_id)
    try:
        data_url = render_preview_data_url(doc.raw_bytes, doc.file_type, page_number=page)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Preview rendering failed: {exc}") from exc
    return {"doc_id": doc_id, "page": page, "data_url": data_url, "page_count": len(doc.pages)}


@router.post("/{doc_id}/search", response_model=List[DocumentSearchResult])
async def search_document(
    doc_id: str,
    payload: DocumentSearchRequest,
    x_session_id: Optional[str] = Header(default=None),
):
    doc = _require_owned_document(doc_id, x_session_id)
    q_emb = None
    if doc.index._has_embeddings and gemini_service.is_configured():
        res = await gemini_service.embed_texts([payload.query])
        if res:
            q_emb = res[0]
    return doc.index.search(payload.query, top_k=payload.top_k, query_embedding=q_emb)


@router.post("/compare", response_model=DocumentCompareResponse)
async def compare_two_documents(
    payload: DocumentCompareRequest,
    x_session_id: Optional[str] = Header(default=None),
):
    doc_a = _require_owned_document(payload.doc_id_a, x_session_id)
    doc_b = _require_owned_document(payload.doc_id_b, x_session_id)
    try:
        return await compare_documents(
            doc_a_name=doc_a.filename,
            doc_a_text=doc_a.full_text,
            doc_b_name=doc_b.filename,
            doc_b_text=doc_b.full_text,
            language=payload.language,
        )
    except AIConfigurationError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except AIServiceError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc


@router.delete("/{doc_id}")
async def delete_document(doc_id: str, x_session_id: Optional[str] = Header(default=None)):
    _require_owned_document(doc_id, x_session_id)
    store.delete_document(doc_id)
    log_privacy_safe_event("document_deleted", doc_id=doc_id)
    return {"deleted": True, "doc_id": doc_id}


@router.delete("/session/clear")
async def clear_session_data(x_session_id: Optional[str] = Header(default="default-session")):
    session_id = (x_session_id or "default-session").strip()[:80]
    removed = store.clear_session(session_id)
    log_privacy_safe_event("session_cleared", removed_documents=removed)
    return {"cleared": True, "removed_documents": removed}
