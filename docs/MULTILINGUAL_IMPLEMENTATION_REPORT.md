# Janasetu AI — Multilingual Language Expansion Report

**Date:** 2026-12-12  
**Project:** `E:\projects\janasetu AI`  
**Status:** **IMPLEMENTED & VERIFIED LOCALLY** — **not committed, pushed, or deployed** (waiting for your approval).

---

## 1. Feature-Support Matrix (All Languages Preserved + Added)

| Language | Code | Text / Glossary | Gemini Analysis & Q&A | Cross-Lingual RAG | OCR Pack | STT (Browser) | TTS Provider |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **English** *(existing)* | `en` | Full | Full | Full | `eng` (installed) | Browser supported | Sarvam `bulbul:v4-flash` + browser fallback |
| **Telugu** *(existing, preserved)* | `te` | Full | Full | Full (`cross_lingual`) | `tel` (installed) | Browser supported | Sarvam `bulbul:v4-flash` + Unicode guard |
| **Hindi** *(existing, preserved)* | `hi` | Full | Full | Full (`cross_lingual`) | `hin` (installed) | Browser supported | Sarvam `bulbul:v4-flash` + browser fallback |
| **Gujarati** *(NEW — priority)* | `gu` | Full + 8 glossary terms | Full | Full (`cross_lingual`, `\u0A80-\u0AFF`) | `guj` added to `Dockerfile` (pending Render rebuild) | Browser supported (`gu-IN`) | Browser dependent (Sarvam `gu-IN` speaker IDs **not yet verified**) |
| **Bhili** *(NEW — tribal)* | `bhb` | Experimental glossary (honest placeholder pending community review) | Experimental | Script-bridge only | Unsupported | Unsupported | Unsupported (honest text fallback) |
| **Gondi** *(existing, preserved)* | `gon` | Experimental glossary | Experimental | Script-bridge only | Unsupported | Unsupported | Unsupported |
| **Lambadi** *(existing, preserved)* | `lmn` | Experimental glossary | Experimental | Script-bridge only | Unsupported | Unsupported | Unsupported |

> **Honesty commitment:** No Bhili translations were fabricated and no unsupported Bhili/Gondi/Lambadi speech capabilities are claimed.

---

## 2. Files Changed

- [translation_service.py](file:///e:/projects/janasetu%20AI/backend/app/services/translation_service.py) — Added Gujarati (`gu`) and Bhili (`bhb`) to `LANGUAGE_REGISTRY` (keeping `en`, `te`, `hi`, `gon`, `lmn` untouched); added Gujarati translations for all 8 `COMMUNITY_GLOSSARY` terms and honest pending-validation markers for Bhili.
- [pdf_service.py](file:///e:/projects/janasetu%20AI/backend/app/services/pdf_service.py) — Added Gujarati Unicode range (`\u0A80-\u0AFF`) to `has_meaningful_text()` and `detect_script_language()`.
- [retrieval_service.py](file:///e:/projects/janasetu%20AI/backend/app/services/retrieval_service.py) — Added `\u0A80-\u0AFF` to `TOKEN_PATTERN`.
- [chat.py](file:///e:/projects/janasetu%20AI/backend/app/api/v1/chat.py) — Added `\u0A80-\u0AFF` to `_has_indic_script()` and `_is_primarily_latin()` for cross-lingual Gujarati → English retrieval.
- [Dockerfile](file:///e:/projects/janasetu%20AI/backend/Dockerfile) — Added `tesseract-ocr-guj` for Linux/Render OCR.
- [index.html](file:///e:/projects/janasetu%20AI/frontend/index.html), [design-tokens.css](file:///e:/projects/janasetu%20AI/frontend/src/styles/design-tokens.css), [tailwind.config.js](file:///e:/projects/janasetu%20AI/frontend/tailwind.config.js) — Added `Noto Sans Gujarati` font stack.
- [LanguageSelector.tsx](file:///e:/projects/janasetu%20AI/frontend/src/components/common/LanguageSelector.tsx) & [AppShell.tsx](file:///e:/projects/janasetu%20AI/frontend/src/components/layout/AppShell.tsx) — Added `Gujarati (ગુજરાતી)` and `Bhili (भीली / ભીલી)` fallback labels.
- [test_api.py](file:///e:/projects/janasetu%20AI/backend/app/tests/test_api.py) — Added `test_gujarati_and_bhili_language_registry_and_detection()` and extended cross-lingual detection test with Gujarati.

---

## 3. Live Cross-Lingual Q&A Verification (Synthetic 2-Page `rural_housing.pdf`)

| Lang | Question | Status | `found` | Pages | Answer Excerpt |
| --- | --- | --- | --- | --- | --- |
| `gu` | આ યોજના હેઠળ મહત્તમ કેટલી આર્થિક સહાય મળશે? | `200` | `True` | `[1]` | *"આ ગ્રામીણ આવાસ સહાય યોજના હેઠળ મહત્તમ ૧,૫૦,૦૦૦ રૂપિયાની આર્થિક સહાય મળશે (પાના નંબર ૧)."* |
| `gu` | અરજી કરવાની છેલ્લી તારીખ કઈ છે? | `200` | `True` | `[1]` | *"દસ્તાવેજ મુજબ, અરજી કરવાની છેલ્લી તારીખ 31 માર્ચ 2027 છે (પેજ 1)."* |
| `gu` | કયો દસ્તાવેજ જરૂરી છે? | `200` | `True` | `[1]` | *"દસ્તાવેજ મુજબ, અરજી કરવા માટે આધાર કાર્ડ જરૂરી છે (પેજ ૧)."* |
| `te` | ఈ పథకం కింద ఎంత ఆర్థిక సహాయం లభిస్తుంది? | `200` | `True` | `[1]` | *"గ్రామీణ గృహ నిర్మాణ సహాయ పథకం కింద గరిష్టంగా రూ. 1,50,000 ఆర్థిక సహాయం లభిస్తుంది (పేజీ 1)."* |

---

## 4. Automated Test & Build Results

- **Backend `python -m pytest -v`:** **PASSED** (`18 passed, 5 warnings in 9.23s`)
- **Frontend `tsc && vite build`:** **PASSED** (`0` errors; `dist/assets/index-DCFaOTWH.js`, `119.66 kB` gzip)
- **Git status:** Not committed, pushed, or deployed.

---

## 5. Remaining Limitations & Next Steps

1. **Full Static UI Translation Strings:** Dynamic AI outputs (summaries, Q&A, eligibility, risks, action plans) and the 8-term glossary now work in Gujarati; static navigation/button labels across all 11 screens remain in English (can be added with an i18n dictionary layer later if needed).
2. **Sarvam Gujarati Speaker IDs:** Not yet verified against the live Sarvam catalog — Gujarati TTS is therefore honestly marked `browser_dependent`.
3. **Gujarati OCR on Render:** `tesseract-ocr-guj` is added to `backend/Dockerfile` and will install automatically when you push and redeploy Render.
4. **Bhili Community Validation:** Bhili glossary entries are honestly marked pending community validation so no invented tribal translations are presented as authoritative.
