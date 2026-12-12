import logging
import re
from typing import Optional, Tuple

from fastapi import HTTPException, status

logger = logging.getLogger("janasetu.security")

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/jpg",
    "image/png",
    "application/octet-stream",
}

PDF_MAGIC = b"%PDF-"
PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
JPEG_MAGIC = b"\xff\xd8\xff"


def sanitize_filename(filename: str) -> str:
    """Strip path traversal components and control characters."""
    name = (filename or "document").replace("\\", "/").split("/")[-1]
    name = re.sub(r"[^A-Za-z0-9._ -]", "_", name).strip()
    return name[:120] or "document"


def detect_file_type(filename: str, content: bytes) -> Tuple[str, str]:
    """Validate upload extension and magic bytes. Returns (kind, mime)."""
    safe_name = sanitize_filename(filename)
    lower = safe_name.lower()
    ext = ""
    for candidate in ALLOWED_EXTENSIONS:
        if lower.endswith(candidate):
            ext = candidate
            break

    if not ext:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file type. Only PDF, JPG, and PNG files are allowed.",
        )

    if len(content) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded file is empty.",
        )

    if ext == ".pdf":
        if not content.startswith(PDF_MAGIC):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid PDF file header. Please upload a valid PDF document.",
            )
        return "pdf", "application/pdf"

    if ext == ".png":
        if not content.startswith(PNG_MAGIC):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid PNG file header. Please upload a valid PNG image.",
            )
        return "image", "image/png"

    if not content.startswith(JPEG_MAGIC):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid JPEG file header. Please upload a valid JPG image.",
        )
    return "image", "image/jpeg"


def validate_upload_size(size: int, max_bytes: int, max_mb: int) -> None:
    if size > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the maximum allowed size of {max_mb} MB.",
        )


def log_privacy_safe_event(event: str, doc_id: str | None = None, **meta) -> None:
    """Log operational metadata ONLY — never log document text, session IDs, or user questions."""
    safe_meta = {
        k: v
        for k, v in meta.items()
        if k not in {"text", "content", "question", "answer", "api_key", "session_id"}
    }
    logger.info("event=%s doc_id=%s meta=%s", event, doc_id or "-", safe_meta)


def require_session_id(x_session_id: Optional[str]) -> str:
    """Validate X-Session-Id header; return 404 when missing so callers cannot bypass isolation."""
    session_id = (x_session_id or "").strip()
    if not session_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found or session expired.",
        )
    return session_id[:80]


def require_owned_document(doc_id: str, x_session_id: Optional[str]):
    """Enforce strict X-Session-Id ownership against StoredDocument.session_id."""
    from app.services.store import store

    session_id = require_session_id(x_session_id)
    doc = store.get_document(doc_id)
    if not doc or doc.session_id != session_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found or session expired.",
        )
    return doc
