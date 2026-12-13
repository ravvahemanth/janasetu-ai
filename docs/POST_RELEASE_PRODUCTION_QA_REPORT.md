# Janasetu AI — Post-Release Production QA Report

**Date:** 2026-12-13  
**Git Commit:** `8da7845` (`feat: add rental agreement and trilingual welfare demo documents`)  
**Previous Commit:** `8da98bc` (`feat: expand Gujarati neural voice and 5-language support`)  
**Branch:** `main`  
**Frontend URL:** `https://janasetu-ai.netlify.app`  
**Backend URL:** `https://janasetu-ai-backend.onrender.com`  
**Code Changes During QA:** None (read-only verification)

---

## Executive Summary

Both **Netlify** and **Render** have deployed commit `8da7845` cleanly. All live backend API checks passed — including **Gemini 2.5 Flash**, **Sarvam `bulbul:v4-flash`**, **Tesseract 5.5.0 OCR** (`eng`, `tel`, `hin`, `guj`), **all 3 Gujarati neural voice previews**, **both new demo documents** (`rental` and `trilingual`), **live rental analysis**, **cross-lingual Ask AI with page citations**, and **Gujarati TTS synthesis**.

**Real Chrome browser QA** (`https://janasetu-ai.netlify.app`) completed across desktop, `390×844`, and `360×800` with **0 console errors** and **0 failed network requests** — and uncovered **2 real frontend bugs** in the Settings page (`Gujarati` and `Bhili` Neural Voice tabs fall back to displaying English speakers instead of `gu-IN` speakers / Bhili text-only notice, and the *Preferred Explanation Language* dropdown omits Gujarati & Bhili).

---

## Verification Matrix

| # | Check | Method | Result | Notes |
|---|-------|--------|--------|-------|
| 1a | **Render backend deployed latest commits (`8da98bc`, `8da7845`)** | Live HTTP API (`load-sample?variant=rental`, `trilingual`, `/voice/capabilities`) | **PASS** | Both new sample variants and Gujarati `sarvam_neural` capabilities are live on Render. |
| 1b | **Netlify frontend deployed latest commits (`8da98bc`, `8da7845`)** | Live HTML + JS bundle inspection (`/assets/index-BqndQJvU.js`) | **PASS** | Contains updated 5-language Landing Page, 5-language Settings tabs, and all 3 Dashboard demo cards; stale `"3 Languages"` string is gone (`False`). |
| 2 | **Landing page displays all 5 language cards** | Real Chrome browser QA + bundle check | **PASS** | Exact text verified: hero badge `Voice-First · Telugu, Hindi, English, Gujarati & Bhili`, stat `5 Languages / TE, HI, EN, GU & Bhili`, all 5 cards (`తెలుగు`, `हिन्दी`, `English (Simple)`, `ગુજરાતી` as `Voice + Text`, `भीली / ભીલી` as `Experimental · Text`). Hero banner image loaded (`1024×576`, exact 16:9, zero cropping). |
| 3 | **Settings shows Telugu, Hindi, English, Gujarati & Bhili tabs** | Real Chrome browser QA + live API | **PASS (tabs)** / **FAIL (tab content)** | All 5 tabs render (`Telugu`, `Hindi`, `English`, `Gujarati`, `Bhili (Text Only)`). **Bug:** Clicking **Gujarati** or **Bhili** falls back to rendering the 4 **English (`en-IN`)** speakers instead of `gu-IN` speakers or a Bhili text-only disclaimer. Also, *Preferred Explanation Language* dropdown omits Gujarati & Bhili. |
| 4 | **Gujarati neural voice availability & preview playback** | Live backend API + Real Chrome browser QA | **PASS (backend API)** / **FAIL (Settings UI)** | Backend returns 3 valid `gu-IN` speakers (`pooja_gu_conversational`, `pooja_gu_customer`, `bhavik_gu_conversation`), all `200 OK` (`audio/mpeg`). In the **Settings UI**, clicking Play Preview on the Gujarati tab sent `{"language":"en-IN","speaker":"simran_en_conversation"}` (English audio). |
| 5 | **Rental agreement demo document (`variant=rental`)** | Live API + Real Chrome browser QA | **PASS (minor notes)** | Loaded 2 pages (`Page 1 / 2`, `Page 2 / 2`) with readable text, crisp PDF preview, and full Gemini analysis. Minor notes: workspace header classifies it `Welfare Scheme` instead of `Legal Document`; em-dashes extract as `?` in PyMuPDF `helv`. |
| 6 | **Trilingual welfare demo document (`variant=trilingual`)** | Live API + Real Chrome browser QA | **PASS** | Loaded 2 pages with clean, properly rendered **English**, **Telugu (`తెలుగు`)**, and **Hindi (`हिन्दी`)** text on Page 1 and clean summary text on Page 2. |
| 7 | **Dashboard language & OCR capabilities display** | Real Chrome browser QA | **PASS** | Subtitle reads `"Upload, scan, and listen to official notices in Telugu, Hindi, English, Gujarati, or Bhili."` All 3 demo cards render. Camera/OCR note reads `English, Hindi & Telugu` (matches active default packs `eng+tel+hin`). |
| 8a | **Gemini API live status** | Live `GET /health` + Settings UI + live analysis | **PASS** | `Gemini API: Connected` (`gemini-2.5-flash`). Real analysis succeeded (`200 OK`). |
| 8b | **Tesseract OCR live status** | Live `GET /api/v1/documents/ocr-status` + Settings UI | **PASS** | `Tesseract OCR: Available` (`tesseract 5.5.0` at `/usr/bin/tesseract`). Active packs: `eng+tel+hin`; installed packs: `eng`, `tel`, `hin`, `guj` all `true`. |
| 9a | **Document upload (`POST /api/v1/documents/upload`)** | Not executed in this post-release run | **NOT TESTED** | Sample ingestion (`load-sample`) was verified; raw multipart file upload was not re-run in this pass. |
| 9b | **Document analysis (live Gemini)** | Live `POST /api/v1/analysis/{rental_id}/analyze` | **PASS** | Returned `200 OK`, `document_type: "Legal Document"`, `important_dates: 5`, `important_amounts: 5`, `risks: 3`, `action_plan: 3`, `faqs: 4`, `narration_script: 657 chars`. |
| 9c | **Ask AI & citations (EN & TE on trilingual PDF)** | Live `POST /api/v1/chat/ask` | **PASS** | EN: `found: true`, **5 citations**, accurate `15 January 2027` & `Rs. 2,50,000`. TE: `found: true`, **2 citations**, accurate Telugu response (`15 జనవరి 2027`, `రూ. 2,50,000`). |
| 9d | **Voice narration synthesis (`gu`)** | Live `POST /api/v1/voice/synthesize` | **PASS** | Returned HTTP `200 OK`, `98,304 bytes`, `Content-Type: audio/mpeg` (`pooja_gu_conversational`). |
| 10 | **Mobile layouts at `390×844` and `360×800`** | Real Chrome browser QA (visual screenshots) | **PASS (visual)** / **NOT TESTED (numeric `scrollWidth`)** | Zero clipping or overlap on `/`, `/dashboard`, and `/settings` at both `390×844` and `360×800`. Minor polish: `5 Languages` wraps to 2 lines at `360×800`; recent filenames truncate tightly on mobile Dashboard. Programmatic `scrollWidth <= clientWidth` timed out on permission prompt. |
| 11 | **Console & network diagnostics** | Real Chrome browser QA | **PASS** | `0` console errors, `0` warnings, `0` failed network requests across 78 preserved requests (`200`/`204`/`206`/`304` only). |

---

## Live Gujarati Neural Voice Verification (`bulbul:v4-flash`)

| Speaker ID | Endpoint | HTTP Status | Audio Size | Content-Type |
|------------|----------|-------------|------------|--------------|
| `pooja_gu_conversational` | `POST /api/v1/voice/preview` | `200` | `146,688` bytes | `audio/mpeg` |
| `pooja_gu_customer` | `POST /api/v1/voice/preview` | `200` | `137,856` bytes | `audio/mpeg` |
| `bhavik_gu_conversation` | `POST /api/v1/voice/preview` | `200` | `126,336` bytes | `audio/mpeg` |
| `pooja_gu_conversational` | `POST /api/v1/voice/synthesize` | `200` | `98,304` bytes | `audio/mpeg` |

**Bhili (`bhb`) honesty check:** Live backend reports `tts_support: "unsupported"`, `stt_support: "unsupported"` — no fake voice option is exposed.

---

## Session Cleanup

- All synthetic QA requests used isolated ephemeral session IDs (`qa-post-release-*`, `qa-post-keys-*`) and were cleared via `DELETE /api/v1/documents/session/clear` (`200 OK`).
- No real user documents were touched. No secrets were printed or saved.

---

## Actionable Bugs Found in Live Browser QA

1. **HIGH — Settings Neural Voice tabs (`Gujarati` & `Bhili`) fallback bug:**
   - Clicking **Gujarati (ગુજરાતી)** highlights the tab but displays the 4 **English (`en-IN`)** speakers instead of the 3 `gu-IN` speakers returned by the backend. Clicking **Play Preview** sends `{"language":"en-IN","speaker":"simran_en_conversation"}`.
   - Clicking **Bhili (Text Only)** highlights the tab but also displays the 4 English speaker cards instead of a text-only / no-native-voice disclaimer.
2. **MEDIUM — Settings *Preferred Explanation Language* dropdown** only lists `English`, `Telugu`, `Hindi`, `Gondi (Experimental)`, and `Lambadi (Experimental)` — missing **Gujarati** and **Bhili**.
3. **LOW — Demo metadata & mobile polish:**
   - Rental Agreement header shows `Welfare Scheme` instead of `Legal Document` (heuristic classifier) and em-dashes (`—`) render as `?` in PyMuPDF `helv`.
   - `360×800` Landing hero wraps `5 Languages` onto two lines.
   - Mobile Dashboard truncates recent document filenames tightly alongside `Open` + delete buttons.
4. **Settings loading-state copy bug** (documented earlier in `LIVE_SETTINGS_DIAGNOSTIC_REPORT.md`): Cards should display `"Checking…"` while `health === null`.
