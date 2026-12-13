import base64
import re
from typing import List, Tuple

import fitz  # PyMuPDF

from app.core.config import get_settings
from app.schemas.document import DocumentPage
from app.services.ocr_service import ocr_service


def split_into_paragraphs(text: str) -> List[str]:
    """Split page text into clean, citeable paragraphs."""
    normalized = text.replace("\r\n", "\n").replace("\r", "\n")
    raw_blocks = re.split(r"\n\s*\n+", normalized)
    paragraphs: List[str] = []
    for block in raw_blocks:
        lines = [ln.strip() for ln in block.split("\n") if ln.strip()]
        if not lines:
            continue
        merged = " ".join(lines)
        if len(merged) >= 3:
            paragraphs.append(merged)
    # Fallback if a document used single newlines without blank lines
    if len(paragraphs) <= 1 and "\n" in normalized:
        lines = [ln.strip() for ln in normalized.split("\n") if len(ln.strip()) >= 3]
        if len(lines) > 1:
            return lines
    return paragraphs


def has_meaningful_text(text: str) -> bool:
    """Return True if native extracted PDF text is rich enough to skip OCR."""
    cleaned = (text or "").strip()
    if len(cleaned) < 25:
        return False
    # Require at least 12 word-like characters (Latin, Telugu, Devanagari, Gujarati, or digits)
    word_chars = re.findall(r"[A-Za-z0-9\u0900-\u097F\u0A80-\u0AFF\u0C00-\u0C7F]", cleaned)
    return len(word_chars) >= 12


def detect_script_language(text: str) -> str:
    """Lightweight Unicode script heuristic for initial language detection."""
    if not text.strip():
        return "Unknown"
    sample = text[:5000]
    telugu = sum(1 for ch in sample if "\u0C00" <= ch <= "\u0C7F")
    devanagari = sum(1 for ch in sample if "\u0900" <= ch <= "\u097F")
    gujarati = sum(1 for ch in sample if "\u0A80" <= ch <= "\u0AFF")
    latin = sum(1 for ch in sample if ("a" <= ch.lower() <= "z"))

    counts = {
        "Telugu": telugu,
        "Hindi": devanagari,
        "Gujarati": gujarati,
        "English": latin,
    }
    best_lang, best_count = max(counts.items(), key=lambda item: item[1])
    if best_count == 0:
        return "Unknown"
    total = telugu + devanagari + gujarati + latin
    if total > 0 and best_count / total < 0.7:
        secondary = [k for k, v in counts.items() if k != best_lang and v > total * 0.2]
        if secondary:
            return f"{best_lang} / {' / '.join(secondary)}"
    return best_lang


def classify_document_heuristic(text: str, filename: str = "") -> str:
    """Quick keyword classification before full AI analysis."""
    hay = f"{filename} {text[:3500]}".lower()
    if any(k in hay for k in ["leave and license", "rental agreement", "lease agreement", "landlord", "tenant"]):
        return "Legal Document"
    if any(k in hay for k in ["scholarship", "stipend", "post-matric", "pre-matric", "fellowship", "tuition"]):
        return "Scholarship Notification"
    if any(k in hay for k in ["welfare", "scheme", "subsidy", "yojana", "beneficiary", "ration", "pension", "pm-kisan"]):
        return "Welfare Scheme"
    if any(k in hay for k in ["bank", "loan", "emi", "interest rate", "account", "ifsc", "overdraft", "kyc"]):
        return "Bank Notice"
    if any(k in hay for k in ["insurance", "policy", "premium", "claim", "sum assured", "nominee", "coverage"]):
        return "Insurance Policy"
    if any(k in hay for k in ["legal", "court", "notice", "penalty", "section ", "affidavit", "agreement", "lease"]):
        return "Legal Document"
    if any(k in hay for k in ["government", "notification", "circular", "ministry", "department", "g.o."]):
        return "Government Notification"
    return "Official Document"


def extract_pdf_pages(content: bytes) -> Tuple[List[DocumentPage], List[str]]:
    """
    Intelligent hybrid PDF extraction:
    - Uses fast native PyMuPDF text extraction when meaningful text exists.
    - Renders scanned/image-only pages at 220 DPI and runs Tesseract OCR.
    - Preserves original PDF page numbers (1..N) and handles mixed PDFs cleanly.
    """
    settings = get_settings()
    pages: List[DocumentPage] = []
    warnings: List[str] = []

    try:
        doc = fitz.open(stream=content, filetype="pdf")
    except Exception as exc:
        raise ValueError(f"Could not open PDF (file may be corrupt or password-protected): {exc}") from exc

    try:
        total_pages = len(doc)
        if total_pages == 0:
            raise ValueError("PDF contains no pages.")
        if total_pages > settings.max_pages:
            warnings.append(
                f"Document has {total_pages} pages. Only the first {settings.max_pages} pages were processed."
            )
            total_pages = settings.max_pages

        ocr_missing_warned = False
        missing_pack_warned = False
        configured_lang = ocr_service.get_configured_language_string()

        for i in range(total_pages):
            page = doc[i]
            native_text = page.get_text("text").strip()
            text = native_text
            method = "pdf_text"
            ocr_conf = None
            ocr_lang = None
            page_status = "completed"

            if not has_meaningful_text(native_text):
                pix = None
                try:
                    pix = page.get_pixmap(dpi=220, colorspace=fitz.csGRAY)
                    img_bytes = pix.tobytes("png")
                finally:
                    pix = None

                ocr_text, ocr_conf, ocr_warn, ocr_lang = ocr_service.extract_text_from_image_bytes(
                    img_bytes, lang=configured_lang
                )

                if ocr_text:
                    text = ocr_text
                    method = "ocr"
                    if ocr_conf is not None and ocr_conf < 55:
                        page_status = "needs_review"
                    if ocr_warn:
                        # Avoid repeating identical missing-language-pack warning on every page
                        if "not installed:" in ocr_warn and missing_pack_warned:
                            pass
                        else:
                            warnings.append(f"Page {i + 1}: {ocr_warn}")
                            if "not installed:" in ocr_warn:
                                missing_pack_warned = True
                elif native_text:
                    # Keep whatever small native text existed rather than returning empty
                    text = native_text
                    method = "pdf_text"
                    page_status = "needs_review"
                else:
                    method = "none"
                    page_status = "needs_review"
                    if ocr_warn and not ocr_missing_warned:
                        warnings.append(f"Page {i + 1}: {ocr_warn}")
                        if not ocr_service.is_available():
                            ocr_missing_warned = True

            paragraphs = split_into_paragraphs(text) if text else []
            pages.append(
                DocumentPage(
                    page_number=i + 1,
                    text=text,
                    paragraphs=paragraphs,
                    extraction_method=method,
                    ocr_confidence=ocr_conf,
                    ocr_language=ocr_lang,
                    status=page_status,
                    char_count=len(text),
                )
            )
    finally:
        doc.close()

    return pages, warnings


def extract_image_page(content: bytes) -> Tuple[List[DocumentPage], List[str]]:
    """Extract text from a JPG/PNG document using Tesseract OCR."""
    warnings: List[str] = []
    text, ocr_conf, ocr_warn, ocr_lang = ocr_service.extract_text_from_image_bytes(
        content, lang=ocr_service.get_configured_language_string()
    )
    if ocr_warn:
        warnings.append(ocr_warn)
    paragraphs = split_into_paragraphs(text) if text else []
    status = "completed" if text and (ocr_conf is None or ocr_conf >= 55) else "needs_review"
    page = DocumentPage(
        page_number=1,
        text=text,
        paragraphs=paragraphs,
        extraction_method="ocr" if text else "none",
        ocr_confidence=ocr_conf,
        ocr_language=ocr_lang,
        status=status,
        char_count=len(text),
    )
    return [page], warnings


def render_preview_data_url(content: bytes, file_type: str, page_number: int = 1, dpi: int = 130) -> str:
    """Render a PDF page or return image as a base64 PNG/JPEG data URL."""
    if file_type == "image":
        b64 = base64.b64encode(content).decode("ascii")
        mime = "image/png" if content.startswith(b"\x89PNG") else "image/jpeg"
        return f"data:{mime};base64,{b64}"

    doc = fitz.open(stream=content, filetype="pdf")
    try:
        idx = max(0, min(page_number - 1, len(doc) - 1))
        page = doc[idx]
        pix = page.get_pixmap(dpi=dpi)
        png_bytes = pix.tobytes("png")
        pix = None
        b64 = base64.b64encode(png_bytes).decode("ascii")
        return f"data:image/png;base64,{b64}"
    finally:
        doc.close()
