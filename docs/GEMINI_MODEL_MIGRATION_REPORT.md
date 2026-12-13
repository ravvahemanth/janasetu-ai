# Janasetu AI — Gemini Model Migration Report (`gemini-2.5-flash` → `gemini-3.5-flash-lite`)

**Date:** 2026-12-13  
**Issue Resolved:** `Gemini API error (404): This model models/gemini-2.5-flash is no longer available to new users. Update to models/gemini-3.5-flash-lite.`  
**Status:** Local code updated, verified with real Gemini API & automated tests. **Not yet committed, pushed, or deployed.**

---

## 1. Architecture & SDK Inspection

- **SDK / Transport:** The backend does **not** use the legacy `google-generativeai` or `google-genai` Python SDKs. It calls the Gemini REST API (`https://generativelanguage.googleapis.com/v1beta`) directly via **`httpx==0.28.1`**. **No dependency upgrade was required.**
- **Centralization:** Every Gemini call across document analysis, multilingual explanations (`en`, `te`, `hi`, `gu`), Ask AI / RAG, Eligibility Checker, Risk Analysis, Action Planner, Document Comparison, and Voice Assistant Q&A already routes exclusively through `gemini_service` in `backend/app/services/ai_service.py`, which reads `get_settings().gemini_model` from `backend/app/core/config.py`.
- **Retry & Error Handling:** `GeminiService.generate_text()` already handles:
  - `429` (rate limit): honors `Retry-After`, cools down the key, fails over to the next configured key.
  - `500`, `503`, `504` (transient overload): bounded exponential backoff with jitter (`_MAX_TRANSIENT_RETRIES = 2`), optional fallback model (`GEMINI_FALLBACK_MODEL`).
  - `401` / `403`: disables the invalid key and fails over to the next key if configured.
  - `400`: raises immediately without rotating keys.
  - Privacy-safe logging: logs `key_id` (`key_1`/`key_2`/`key_3`), `model`, `status`, `attempt`, and `duration_ms` — never raw API keys or document contents.

---

## 2. Files Changed

| File | Change |
|------|--------|
| `backend/app/core/config.py` | Updated default `gemini_model` from `gemini-2.5-flash` to `gemini-3.5-flash-lite`. |
| `backend/.env` *(gitignored, local)* | Updated `GEMINI_MODEL=gemini-3.5-flash-lite` (all secrets preserved). |
| `backend/.env.example` | Updated `GEMINI_MODEL=gemini-3.5-flash-lite`. |
| `.env.example` | Updated comment and `GEMINI_MODEL=gemini-3.5-flash-lite`. |
| `frontend/src/pages/SettingsPage.tsx` | Removed hardcoded `'gemini-2.5-flash'` fallback display text; now shows `health?.gemini_model || 'Checking…'`. |
| `backend/app/tests/test_gemini_reliability.py` | Updated fixtures to `gemini-3.5-flash-lite`; added parameterized `500`/`504` retry tests; added `test_default_model_and_no_retired_gemini_2_5_flash_in_active_code()`. |

No frontend design, database/storage architecture, prompts, page citations, document coverage checks, multilingual retrieval, or session isolation code was altered.

---

## 3. Verification Results

### Automated Tests & Build
- **Backend pytest (`python -m pytest -v`):** **30 passed** (including `test_500_and_504_retry_and_recover[500]`, `[504]`, and `test_default_model_and_no_retired_gemini_2_5_flash_in_active_code`).
- **Frontend build (`tsc && vite build`):** **Passed (0 errors)** — `dist/assets/index-Bp7maTvt.js` (`121.28 kB` gzip).

### Real Live Gemini API Tests
| Test | Result | Evidence |
|------|--------|----------|
| Direct REST `generateContent` (`gemini-3.5-flash-lite`) | **PASS** | HTTP `200`, reply `'OK'` |
| FastAPI `GET /health` | **PASS** | `gemini_model: "gemini-3.5-flash-lite"`, `gemini_configured: true` |
| FastAPI `POST /api/v1/chat/ask` (RAG + citations) | **PASS** | HTTP `200` in **`1,250 ms`**, `found: True`, **`5` citations** (`"must not exceed Rs. 2,00,000"`) |
| FastAPI `POST /api/v1/analysis/{id}/analyze` (`en`) | **Transient 503** | Google returned temporary `503` on all 3 backoff attempts; backend returned clean `502` friendly message (*"temporarily experiencing high AI service demand"*). |

*(Note: `en`, `te`, `hi`, `gu` analysis, eligibility, and comparison calls were blocked behind the transient `503` during that run; re-verify after Render deployment when upstream demand clears.)*

---

## 4. Exact Render Deployment Instructions

1. **Commit & push** the changed files to `origin/main` (only after your approval).
2. Open the **Render Dashboard** → select **`janasetu-ai-backend`** → **Environment**.
3. Check the **`GEMINI_MODEL`** environment variable:
   - If `GEMINI_MODEL` is currently set to `gemini-2.5-flash`, **update it to `gemini-3.5-flash-lite`** (or delete it so the new backend default `gemini-3.5-flash-lite` takes effect).
   - *(Optional)* Leave `GEMINI_FALLBACK_MODEL` empty or set to a verified available model you have access to.
   - Do **not** modify `GEMINI_API_KEY` or `SARVAM_API_KEY`.
4. Click **Save Changes** (triggers an automatic redeploy).
5. **Verify live after deploy:**
   - `GET https://janasetu-ai-backend.onrender.com/health` → confirm `"gemini_model": "gemini-3.5-flash-lite"`.
   - Open `https://janasetu-ai.netlify.app/settings` → confirm Gemini card shows `Connected` and `Model: gemini-3.5-flash-lite`.
   - Load a demo document and run **Analyze Document** + **Ask AI** to confirm end-to-end production recovery.
