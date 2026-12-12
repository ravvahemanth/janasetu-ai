# Janasetu AI — Analysis, Chat & Voice Session Security Report

**Date:** 2026-12-12  
**Project:** `E:\projects\janasetu AI`  
**Status:** **FIXED & VERIFIED** (no commit, no push, no deploy performed).

---

## 1. Vulnerabilities Discovered & Fixed

| Router / Module | Endpoint / Method | Previous Gap | Fix Applied |
| --- | --- | --- | --- |
| `documents.py` | `GET /{doc_id}`, `/preview`, `POST /search`, `/compare`, `DELETE /{doc_id}` | Duplicated local helper | Now reuses shared `require_owned_document()` from `app.core.security`. |
| `analysis.py` | `POST /{doc_id}/analyze`, `GET /{doc_id}/calendar`, `POST /{doc_id}/eligibility-check`, `GET /{doc_id}/report` | No `X-Session-Id` ownership check | Enforces `require_owned_document(doc_id, x_session_id)` → `404` on mismatch or missing header. |
| `analysis.py` | `POST /translate` | Standalone text translation (no doc access) | Intentionally kept standalone. |
| `chat.py` | `POST /ask` | Defaulted missing header to `"default-session"`, did not verify `doc.session_id` | Enforces `require_session_id()` + `require_owned_document(payload.doc_id, session_id)` → `404`. |
| `chat.py` | `GET /conversations` | Returned conversations from **all** sessions | Enforces `require_session_id()`, validates `doc_id` ownership if supplied, filters by `session_id`. |
| `store.py` | `get_or_create_conversation()` | Allowed reusing another session's `conversation_id` | Only reuses when `conv.session_id == session_id and conv.doc_id == doc_id`; otherwise creates a new UUID conversation. |
| `store.py` | `list_conversations()` | No `session_id` filter | Strictly filters by `session_id` (returns `[]` if missing). |
| `voice.py` | `GET /{doc_id}/narration` | No `X-Session-Id` ownership check | Enforces `require_owned_document(doc_id, x_session_id)` → `404`. |
| `voice.py` + `sarvam_tts_service.py` | `POST /synthesize`, `POST /preview` | Cache key omitted `session_id` | Standalone TTS preserved without requiring a document; cache key now scopes by `session_id` (or `"public"` when absent). |
| `security.py` | `log_privacy_safe_event()` | Did not strip `session_id` from logs | Added `"session_id"` to the redacted metadata set. |

---

## 2. Frontend Compatibility Changes

- [documentService.ts](file:///e:/projects/janasetu%20AI/frontend/src/services/documentService.ts): Updated `synthesizeSpeech()` and `previewVoice()` (the only two calls using raw `fetch` instead of `apiRequest`) to send `'X-Session-Id': getSessionId()`.
- All other endpoints already used `apiRequest()` in [api.ts](file:///e:/projects/janasetu%20AI/frontend/src/services/api.ts) which consistently transmits `X-Session-Id`.

---

## 3. Regression Tests Added

Added `test_analysis_chat_voice_session_isolation()` in [test_api.py](file:///e:/projects/janasetu%20AI/backend/app/tests/test_api.py) using the real `EphemeralStore` (zero mocked ownership checks):
- **Analysis:** Cross-session and missing-header requests to `/analyze`, `/calendar`, `/eligibility-check`, `/report` all return `404`; same-session `/calendar` returns `200`.
- **Chat:** Cross-session and missing-header `/ask` and `/conversations?doc_id=...` return `404`; `GET /conversations` hides Session A's conversation from Session B; reusing Session A's `conversation_id` creates a brand-new conversation for Session B.
- **Voice:** Cross-session and missing-header `GET /{doc_id}/narration` return `404`; same-session passes ownership check (`400` because unanalyzed); `sarvam_tts_service._cache_key()` produces distinct keys for different sessions.

---

## 4. Verification Results

| Check | Status | Notes |
| --- | --- | --- |
| Backend `python -m pytest -v` | `PASSED` | **16 / 16 passed** (run below). |
| Frontend `npm run build` | `PASSED` | `0` errors (run below). |
| Git commit / push / deploy | `NOT TESTED` | Intentionally not run per your request. |

---

## 5. Security Boundaries & Remaining Limitations

- **Session isolation vs. Authentication:** Client-generated `X-Session-Id` provides **logical session isolation and document ownership checks** against accidental or casual cross-session access — it is **not** cryptographic user authentication and does not protect against deliberate theft of another user's session ID.
- **Persistence:** `EphemeralStore` and the Sarvam TTS cache are in-memory and reset on server restart, redeploy, or TTL expiry (`SESSION_TTL_MINUTES=120`).
- **Live Server Restart:** Restart the local FastAPI server to pick up the updated route security checks live.
