# Janasetu AI — REST API Documentation

Base URL (local): `http://127.0.0.1:8000`
Interactive OpenAPI docs: `http://127.0.0.1:8000/docs`

All session-scoped endpoints accept an optional `X-Session-Id` header.

## System

- `GET /health` — Health check, Gemini API configuration status (`gemini_configured`), Tesseract OCR availability (`ocr_available`), upload limit, and session TTL.

## Documents (`/api/v1/documents`)

- `POST /api/v1/documents/upload` — Multipart form upload (`file`, `consent=true`). Validates extension (PDF/JPG/PNG), magic bytes, and size limit. Extracts page-wise text via PyMuPDF with Tesseract OCR fallback for scanned pages.
- `POST /api/v1/documents/load-sample?variant=v1|v2` — Loads realistic demo government scholarship notifications (v1 original and v2 revised for document comparison).
- `GET /api/v1/documents` — Lists active session documents.
- `GET /api/v1/documents/{doc_id}` — Returns page-wise extracted text, paragraphs, metadata, and extraction warnings.
- `GET /api/v1/documents/{doc_id}/preview?page=1` — Renders the original PDF page or image as a base64 data URL.
- `POST /api/v1/documents/{doc_id}/search` — Hybrid vector/BM25 semantic+keyword search across all pages with paragraph indices and scores.
- `POST /api/v1/documents/compare` — Compares two uploaded documents for changed dates, amounts, and conditions.
- `DELETE /api/v1/documents/{doc_id}` — Permanently deletes a document and its conversations from memory.
- `DELETE /api/v1/documents/session/clear` — Deletes all documents and conversations belonging to `X-Session-Id`.

## Analysis (`/api/v1/analysis`)

- `POST /api/v1/analysis/{doc_id}/analyze` — Full document intelligence in English, Telugu, Hindi, or experimental tribal languages (Gondi/Lambadi): simple summary, narration script, key facts, dates, amounts, required documents, sections, eligibility criteria, action plan, risks, and FAQs. Requires `GEMINI_API_KEY` (returns `503` if missing; never fabricates AI output).
- `POST /api/v1/analysis/{doc_id}/eligibility-check` — Compares user-provided values against extracted criteria and returns `met`, `unmet`, or `unknown` with disclaimer.
- `GET /api/v1/analysis/{doc_id}/calendar` — Returns reminder-ready deadline events from the action plan.
- `POST /api/v1/analysis/translate` — Context-aware translation and plain-language simplification with glossary matching.
- `GET /api/v1/analysis/{doc_id}/report` — Downloads a simplified plain-text report.

## RAG Q&A (`/api/v1/chat`)

- `POST /api/v1/chat/ask` — Retrieves top supporting paragraphs, answers strictly from evidence, cites page numbers and paragraph indices, flags missing information, and generates natural `spoken_answer` + follow-up suggestions.
- `GET /api/v1/chat/conversations` — Lists recent conversations in memory.

## Voice (`/api/v1/voice`)

- `GET /api/v1/voice/capabilities` — Honest provider-independent TTS/STT capability matrix per language.
- `GET /api/v1/voice/{doc_id}/narration` — Returns segmented narration script mapped to section titles and page references for exact pause/interrupt/resume positioning.

## Languages & Glossary (`/api/v1/languages`)

- `GET /api/v1/languages` — Supported languages, dialects, and honest speech capability metadata.
- `GET /api/v1/languages/glossary` — Community plain-language glossary for common official terms.
- `POST /api/v1/languages/feedback` — Submits community translation improvement feedback.
