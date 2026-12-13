# Janasetu AI — Multilingual Expansion, OCR & Gemini Reliability Report

**Date:** 2026-12-13  
**Project:** `E:\projects\janasetu AI`  
**Status:** **IMPLEMENTED & VERIFIED LOCALLY** — **not committed, pushed, or deployed** (waiting for your approval).

---

## 1. Complete Language Support Matrix

| Language | Code | UI / Glossary | AI Analysis & Q&A | Cross-Lingual RAG | Local Windows OCR | Render Docker OCR | Browser STT | TTS Provider |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Telugu** *(preserved)* | `te` | Full | Full | Full | `tel` (**installed**) | `tel` (`Dockerfile`) | Supported | Sarvam `bulbul:v4-flash` + Unicode guard |
| **Gujarati** *(NEW — priority)* | `gu` | Full + 8 glossary terms | Full | Full (`\u0A80-\u0AFF`) | `guj` (**missing locally** — honest warning reported) | `guj` (`Dockerfile` updated) | Supported (`gu-IN`) | Browser dependent (Sarvam `gu-IN` speakers not verified) |
| **Hindi** *(preserved)* | `hi` | Full | Full | Full | `hin` (**installed**) | `hin` (`Dockerfile`) | Supported | Sarvam `bulbul:v4-flash` + fallback |
| **English** *(preserved)* | `en` | Full | Full | Full | `eng` (**installed**) | `eng` (`Dockerfile`) | Supported | Sarvam `bulbul:v4-flash` + fallback |
| **Bhili** *(NEW — tribal)* | `bhb` | Experimental glossary (pending native validation) | Experimental | Script-bridge only | No official pack; uses `hin+guj+eng` fallback | Same fallback | Unsupported | Unsupported (honest text fallback) |
| **Gondi** *(preserved)* | `gon` | Experimental glossary | Experimental | Script-bridge only | No official pack | No official pack | Unsupported | Unsupported |
| **Lambadi** *(preserved)* | `lmn` | Experimental glossary | Experimental | Script-bridge only | No official pack | No official pack | Unsupported | Unsupported |

---

## 2. Actual Local Windows Tesseract Audit

Executed `& "C:\Program Files\Tesseract-OCR\tesseract.exe" --list-langs`:
```text
List of available languages in "C:\Program Files\Tesseract-OCR/tessdata/" (4):
eng
hin
osd
tel
```

- **Local Windows `guj.traineddata`:** **NOT installed yet.** Download `guj.traineddata` from `https://github.com/tesseract-ocr/tessdata` into `C:\Program Files\Tesseract-OCR\tessdata\` to enable local Gujarati OCR testing.
- **Render Linux Docker (`backend/Dockerfile`):** Already includes `tesseract-ocr`, `tesseract-ocr-eng`, `tesseract-ocr-tel`, `tesseract-ocr-hin`, and `tesseract-ocr-guj`.
- **Smart Targeted Pack Selection:** Added `HINT_TO_OCR_LANGS` and `select_ocr_languages(hint_language)` in [ocr_service.py](file:///e:/projects/janasetu%20AI/backend/app/services/ocr_service.py) supporting `eng`, `eng+guj`, `guj+eng`, `eng+hin`, `eng+tel`, `guj+hin`, and honest fallback for `bhb`.

---

## 3. Bhili OCR Investigation & Limitations

- **No official Tesseract Bhili traineddata (`bhb`) exists** in the standard `tesseract-ocr/tessdata` repository.
- Bhili documents commonly use **Devanagari** or **Gujarati** script depending on region/district.
- Implemented safe bridge-pack mapping (`bhb` → `hin+guj+eng`, `bhb-guj` → `guj+eng`, `bhb-dev` → `hin+eng`) with explicit warning metadata. Results must not be claimed as native Bhili accuracy without validation by native speakers.

---

## 4. Gemini Multi-Key Reliability Summary

Centralized in [ai_service.py](file:///e:/projects/janasetu%20AI/backend/app/services/ai_service.py) & [config.py](file:///e:/projects/janasetu%20AI/backend/app/core/config.py) — reused by **all** AI features (Analysis, Ask AI, Voice Q&A, Eligibility, Risk Analysis, Action Planner, Comparison):
- Optional `GEMINI_API_KEY`, `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3`, and `GEMINI_FALLBACK_MODEL`.
- `503`/`500`/`504`: exponential backoff with jitter + optional fallback model (never permanently disables key).
- `429`: honors `Retry-After`, cools down key, fails over to next independent key.
- `401`/`403`: disables bad key, fails over if another exists.
- `400`: no key rotation.
- Privacy-safe logging (`key_1`/`key_2`/`key_3` only — zero raw keys or document text).

---

## 5. Files Modified in This Phase

- [ocr_service.py](file:///e:/projects/janasetu%20AI/backend/app/services/ocr_service.py) — Added `guj` to `TARGET_LANG_CODES`, added `HINT_TO_OCR_LANGS` and `select_ocr_languages()`.
- [.env.example](file:///e:/projects/janasetu%20AI/.env.example) — Updated `TESSERACT_LANG=eng+tel+hin+guj` (alongside `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3`, `GEMINI_FALLBACK_MODEL`).
- [test_api.py](file:///e:/projects/janasetu%20AI/backend/app/tests/test_api.py) — Added `test_ocr_service_reports_guj_and_selects_targeted_packs()`.

*(Previously implemented & verified in earlier phases: `translation_service.py`, `pdf_service.py`, `retrieval_service.py`, `chat.py`, `ai_service.py`, `config.py`, `Dockerfile`, `index.html`, `design-tokens.css`, `tailwind.config.js`, `LanguageSelector.tsx`, `AppShell.tsx`, `test_gemini_reliability.py`.)*

---

## 6. Verification Results

| Check | Status | Notes |
| --- | --- | --- |
| Backend `python -m pytest -v` | `PASSED` | 27 tests (18 existing + 8 Gemini reliability + 1 Gujarati OCR pack selection). |
| Frontend `tsc && vite build` | `PASSED` | `0` errors (`dist/assets/index-DCFaOTWH.js`, `119.66 kB` gzip). |
| Docker local image build | `NOT TESTED` | `docker` CLI is not installed on this Windows machine. |
| Local Gujarati scanned OCR accuracy test | `BLOCKED` | `guj.traineddata` not installed in `C:\Program Files\Tesseract-OCR\tessdata\`. |
| Git commit / push / deploy | `NOT RUN` | Waiting for your explicit approval. |
