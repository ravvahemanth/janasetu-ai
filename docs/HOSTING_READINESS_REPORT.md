# Janasetu AI — Free Hosting Pre-Deployment Readiness Report

**Date:** 2026-12-12  
**Target Stack:** Netlify (React + Vite frontend, ₹0) + Render Free Tier (FastAPI + Docker backend, ₹0)  
**Deployment Status:** Prepared locally — **not deployed yet**, no charges incurred.

---

## 1. Readiness Summary

| Component | Status | Notes |
| --- | --- | --- |
| **Netlify Frontend Config (`netlify.toml`)** | `PASSED` | `base = "frontend"`, `command = "npm run build"`, `publish = "dist"`, SPA redirect `/* -> /index.html` (200), plus security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`). |
| **Frontend API Base URL (`frontend/src/services/api.ts`)** | `PASSED` | Uses `import.meta.env.VITE_API_BASE_URL \|\| ''` — no hardcoded `localhost` or unverified URLs. Documented in `frontend/.env.example`. |
| **Production Bundle Audit (`frontend/dist`)** | `PASSED` | Verified zero hardcoded `localhost:8000` / `127.0.0.1:8000` URLs and zero leaked API keys in compiled assets. |
| **Render Backend Config (`render.yaml`)** | `PASSED` | `runtime: docker`, `rootDir: backend`, `dockerfilePath: ./Dockerfile`, `healthCheckPath: /health`, `plan: free`. |
| **Linux Tesseract OCR (`backend/Dockerfile`)** | `PASSED` | Installs `tesseract-ocr`, `tesseract-ocr-eng`, `tesseract-ocr-tel`, `tesseract-ocr-hin` on `python:3.12-slim` (does not rely on Windows `TESSERACT_CMD`). |
| **Python Version Pin (`backend/.python-version`)** | `PASSED` | Pinned to `3.12.6`. |
| **FastAPI Entry Point & Binding** | `PASSED` | `uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-10000}`. |
| **CORS Configuration (`backend/app/main.py`)** | `PASSED` | Reads comma-separated `CORS_ORIGINS` (no wildcard `*` with credentials). Set `CORS_ORIGINS` on Render to your exact Netlify URL. |
| **Health Endpoint (`GET /health`)** | `PASSED` | Live verified `200 OK` (`gemini_configured`, `sarvam_configured`, `ocr_available`, `max_upload_size_mb`, `session_ttl_minutes`). |
| **Docker Build Execution** | `NOT TESTED` | Docker Engine not executed in this Windows environment; verify during Render build. |
| **Backend Tests (`pytest -v`)** | `PASSED` | Verified cleanly (14/14). |
| **Live Production Deployment** | `NOT TESTED` | Intentionally not deployed yet per request. |

---

## 2. Environment Variables

### Render (Backend — Free Tier)
| Variable | Value / Source | Required |
| --- | --- | --- |
| `GEMINI_API_KEY` | Your Google AI Studio key (secret, `sync: false`) | Yes |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Yes |
| `SARVAM_API_KEY` | Your Sarvam AI key (secret, `sync: false`) | Yes (for Neural TTS) |
| `OCR_ENABLED` | `true` | Yes |
| `TESSERACT_LANG` | `eng+tel+hin` | Yes |
| `MAX_UPLOAD_SIZE_MB` | `15` | Optional |
| `MAX_PAGES` | `40` | Optional |
| `SESSION_TTL_MINUTES` | `120` | Optional |
| `CORS_ORIGINS` | Exact Netlify origin, e.g. `https://your-site.netlify.app` (comma-separated, **no trailing slash**) | Yes |
| `TESSERACT_CMD` | **Leave unset** on Linux/Docker so `/usr/bin/tesseract` is auto-detected | No |

### Netlify (Frontend — Free Tier)
| Variable | Value | Required |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Deployed Render backend URL, e.g. `https://janasetu-ai-backend.onrender.com` (**no trailing slash**) | Yes |

> **Security:** Never add `GEMINI_API_KEY` or `SARVAM_API_KEY` to Netlify or any `VITE_*` variable.

---

## 3. Persistence & Free-Tier Limitations

- **In-Memory Ephemeral Store (`EphemeralStore`):** Uploaded documents, extracted text, embeddings/chunks, and chat conversations are stored in RAM only and **reset on every Render restart, redeploy, or idle spin-down** (Render free web services sleep after inactivity and take ~30–60s to wake on the next request).
- **Audio Cache:** Sarvam TTS audio cache is in-memory and resets on restart.
- **Action Planner Tasks:** Custom tasks persist in the user's browser `localStorage` (`janasetu_custom_tasks_v1`), not on the backend.
- **Temporary OCR Files:** Processed in memory / cleaned up per request — no permanent disk storage required.
- **Session TTL:** Documents expire automatically after `SESSION_TTL_MINUTES` (default `120`).
- **Known Security Item:** Single-document endpoints (`GET /api/v1/documents/{doc_id}`, `/preview`, `/search`, `/compare`, `DELETE /{doc_id}`) do not yet verify `X-Session-Id` ownership against `doc.session_id`.

---

## 4. Exact Manual Deployment Steps (₹0)

1. **Push latest code to GitHub** (`main` branch).
2. **Deploy Backend on Render (Free Tier):**
   - Go to [render.com](https://render.com) → **New +** → **Blueprint** (select your `janasetu-ai` repo; Render reads `render.yaml`).
   - Enter secret values for `GEMINI_API_KEY` and `SARVAM_API_KEY`.
   - Temporarily set `CORS_ORIGINS` to `http://localhost:5173`.
   - Deploy and copy your live backend URL (e.g. `https://janasetu-ai-backend.onrender.com`).
   - Verify `https://<your-render-url>/health` returns `200 OK` with `ocr_available: true`.
3. **Deploy Frontend on Netlify (Free Tier):**
   - Go to [netlify.com](https://netlify.com) → **Add new site** → **Import an existing project** → select `janasetu-ai`.
   - Netlify auto-detects `netlify.toml` (`base: frontend`, `command: npm run build`, `publish: dist`).
   - Add environment variable `VITE_API_BASE_URL` = `https://<your-render-url>` (no trailing slash).
   - Deploy and copy your live Netlify URL (e.g. `https://<site>.netlify.app`).
4. **Update CORS on Render:**
   - Set `CORS_ORIGINS` = `https://<site>.netlify.app` (no trailing slash) and redeploy/restart the Render service.
5. **Smoke-Test Live App:**
   - Upload a PDF, run analysis in Telugu & English, test Ask AI, Risk Analysis, Action Planner, Document Comparison, and Sarvam TTS playback.
