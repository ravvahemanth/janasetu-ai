# Janasetu AI — Live Settings Diagnostic Report

**Date:** 2026-12-13  
**Live Frontend:** `https://janasetu-ai.netlify.app`  
**Live Backend:** `https://janasetu-ai-backend.onrender.com`  
**Action Taken:** Read-only diagnostic — **no code modified, no Render env vars changed, no commit/push/deploy**.

---

## 1. Live Backend Reality (Verified Directly)

| Endpoint | HTTP Status | Actual Live Output |
| --- | --- | --- |
| `GET /health` | **`200 OK`** | `gemini_configured: true` (`gemini-2.5-flash`), `sarvam_configured: true` (`bulbul:v4-flash`), `ocr_available: true` (`tesseract 5.5.0` at `/usr/bin/tesseract`) |
| `GET /api/v1/documents/ocr-status` | **`200 OK`** | `supported_languages: ["eng","guj","hin","osd","tel"]`, `language_packs: {"eng": true, "tel": true, "hin": true, "guj": true}`, `missing_languages: []` |
| `GET /api/v1/voice/capabilities` | **`200 OK`** | `sarvam_configured: true`, `tts_provider: "sarvam_bulbul_v4_flash"`, `tts_model: "bulbul:v4-flash"` |

**Conclusion:** All three services (**Gemini**, **Sarvam TTS**, and **Tesseract OCR including `eng`, `tel`, `hin`, AND `guj`**) are **live, installed, and configured properly on Render**.

---

## 2. Exact Root Cause of the Misleading Mobile Screenshot

In [SettingsPage.tsx](file:///e:/projects/janasetu%20AI/frontend/src/pages/SettingsPage.tsx#L117-L160):

- When the Settings page loads on mobile (especially if Render free tier is waking from sleep or the network is slow), `health` is initially **`null`**.
- **Gemini card** checks `health?.gemini_configured` — when `health` is `null` (loading or transient fetch failure), it renders **`"Key Not Configured"`** in amber instead of `"Checking…"`.
- **Tesseract OCR card** checks `health?.ocr_available` — when `health` is `null`, it renders **`"Not Installed"`** instead of `"Checking…"`.
- **Sarvam TTS card** checks `health?.sarvam_configured || capabilities?.sarvam_configured` — so if `fetchCapabilities()` finishes first (or is already cached in `useVoiceStore`), Sarvam appears green **`"Connected"`** while Gemini and OCR falsely look missing/uninstalled.
- **No `healthError` or retry button** is shown if `GET /health` fails transiently.

---

## 3. Gemini Multi-Key Compatibility

- Live backend currently checks `GEMINI_API_KEY`, `GEMINI_API_KEY_2`, and `GEMINI_API_KEY_3` (pushed in commit `cebad6e`), plus optional `GEMINI_FALLBACK_MODEL`.
- Zero API key values were logged, printed, or exposed.

---

## 4. Exact Recommended Fix (Not Applied Yet)

In [SettingsPage.tsx](file:///e:/projects/janasetu%20AI/frontend/src/pages/SettingsPage.tsx):

1. Track a **3-state status** for every card (`loading` when `health === null`, `connected` when `true`, `not_configured` / `not_installed` only when `health !== null && value === false`).
2. Add a small **Retry Status Check** button if `GET /health` fails or times out (e.g. Render cold start).
3. Keep the existing mobile responsive grid (`grid-cols-1 sm:grid-cols-3`) and Dark/Light theme tokens unchanged.

---

## 5. Deployment / Hosting Requirements

- **No Render environment variable changes needed** — `GEMINI_API_KEY`, `SARVAM_API_KEY`, and all 4 Tesseract packs (`eng`, `tel`, `hin`, `guj`) are already live and verified.
- Optional bonus: update Render's `TESSERACT_LANG` env var from `eng+tel+hin` to `eng+tel+hin+guj` if you want Gujarati enabled in default multi-pack OCR mode (`guj` is already installed inside the Docker container!).
