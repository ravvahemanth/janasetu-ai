# Janasetu AI — Stitch Export Audit & Implementation Report

> **Date:** 2026-12-12  
> **Tailwind Version:** `tailwindcss@^3.4.17` (Tailwind CSS v3 with PostCSS `tailwindcss` + `autoprefixer`)  
> **Design Source:** `stitch_janasetu_ai_document_platform/` (11 HTML screens + `janasetu_ai_design_system.md`)

---

## 1. Original CSS Error & Root Cause

- **Error:** `[plugin:vite:css] [postcss] The text-on-surface class does not exist.`
- **Root Cause:** The Vite dev server started *before* `frontend/tailwind.config.js` was updated with Stitch tokens, so its in-memory PostCSS/Tailwind v3 config cache did not contain `on-surface`. In addition, the earlier integration had not added the exact `light-*` Stitch color aliases (`light-primary`, `light-secondary`, `light-surface`, `light-on-surface`, etc.), `background`/`on-background`, or `transitionDuration['120']`, nor loaded **Material Symbols Outlined**.
- **Fix:**
  - Created canonical CSS variables in `frontend/src/styles/design-tokens.css` imported from `frontend/src/index.css`.
  - Configured **both** short Stitch tokens (`primary`, `secondary`, `surface`, `on-surface`, `outline`, `danger`, `caution`, `success`, `background`, `on-background`) **and** all exact `light-*` Stitch aliases in `frontend/tailwind.config.js`.
  - Loaded **Alata**, **Instrument Sans**, **Source Code Pro**, **Noto Sans Telugu**, **Noto Sans Devanagari**, and **Material Symbols Outlined** in `frontend/index.html`.
  - Restarted the Vite dev server (`http://localhost:5173`).

---

## 2. Screen-by-Screen Conversion & Integration Status

| # | Stitch Export | Route | Implementation | Status |
|---|---|---|---|---|
| 1 | `landing_page/code.html` | `/` | Converted directly into `LandingPage.tsx` + `Navbar.tsx` + `BrandLogo.tsx` (exact SVG logo mark, 2-column hero, civic product preview card, Telugu/Hindi/English quote cards, 6-card feature grid, 3-step How It Works band, navy Privacy block, footer). | **PASSED** (build + live dev CSS) |
| 2 | `dashboard/code.html` | `/dashboard` | Converted into `Dashboard.tsx` inside `AppShell.tsx` (`260px` desktop sidebar, `#061542` active pill, Selected Language card, Upload + Live Camera Scanner primary cards, Quick AI Tools row, real recent documents & conversations). | **PASSED** (build + live API) |
| 3 | `document_upload/code.html` | `/upload` | `UploadPage.tsx` reusing `UploadDropzone`, `CameraScannerModal`, live OCR status strip. | **PARTIALLY IMPLEMENTED** (upload/OCR API passed; live webcam requires manual browser check) |
| 4 | `document_workspace/code.html` | `/workspace/:docId` | `DocumentWorkspace.tsx` + `DocumentViewer.tsx` (page-by-page OCR/text status strip, evidence highlighting, original page preview, in-doc search). | **PASSED** (API + OCR + Gemini + RAG verified) |
| 5 | `voice_ai_assistant/code.html` | `/voice-assistant` | `VoiceAssistantPage.tsx` reusing `ActiveDocBar`, `VoiceAssistantPanel`, `DocumentViewer` (Sarvam Bulbul V4 Flash `te-IN`, `hi-IN`, `en-IN`). | **PARTIALLY IMPLEMENTED** (backend synthesis verified; subjective browser audio/mic check pending) |
| 6 | `ask_ai/code.html` | `/ask-ai` | `AskAIPage.tsx` reusing `ActiveDocBar`, `ChatPanel`, `DocumentViewer`. | **PASSED** (RAG + page citations verified) |
| 7 | `eligibility_checker/code.html` | `/eligibility` | `EligibilityPage.tsx` reusing `ActiveDocBar`, `EligibilityPanel`. | **PASSED** (API verified) |
| 8 | `action_planner/code.html` | `/action-planner` | `ActionPlannerPage.tsx` reusing `ActiveDocBar`, `ActionPlanPanel`. | **PASSED** (API verified) |
| 9 | `risk_analysis/code.html` | `/risk-analysis` | `RiskAnalysisPage.tsx` reusing `ActiveDocBar`, `RisksPanel`. | **PASSED** (API verified) |
| 10 | `document_comparison/code.html` | `/document-comparison` | `DocumentComparisonPage.tsx` reusing `ActiveDocBar`, `ComparePanel`. | **PASSED** (v1 vs v2 API verified) |
| 11 | `settings/code.html` | `/settings` | `SettingsPage.tsx` inside `AppShell.tsx` (independent explanation & voice language controls, Sarvam persona picker + preview, Text Size scaling, Simple Mode, High Contrast, OCR status, Privacy/Session clear, Community Glossary). | **PASSED** (build + live `/health` & `/voice/capabilities`) |

---

## 3. Existing Integrations Preserved

- FastAPI backend (`http://127.0.0.1:8000`) — zero replacements, zero mocks.
- Gemini AI (`gemini-2.5-flash`) with hardened JSON parsing & retry.
- Hybrid RAG retrieval with page-level citations.
- Tesseract OCR `v5.5.3` with `eng`, `hin`, `tel`, `osd` installed and verified live.
- Sarvam AI Bulbul V4 Flash Neural TTS (`te-IN`, `hi-IN`, `en-IN`) with Telugu Unicode guard & SHA-256 cache.
- Built-in multi-page `getUserMedia` Camera Scanner modal.
- Ephemeral session privacy & deletion.

---

## 4. Build & Test Status

| Check | Result |
|---|---|
| Frontend TypeScript + Vite production build (`npm run build`) | **PASSED** (0 errors; `index-pcUc_Gs2.css` 8.47 kB gzip, `index-ByXdtlhO.js` 103.24 kB gzip) |
| Backend pytest (`python -m pytest -v`) | **PASSED** (14 / 14 passed) |
| Vite dev server (`http://localhost:5173`) | **PASSED** (ready in 647 ms, serving `/` and `/src/index.css` cleanly) |
| Responsive / Screenshot Visual Comparison (`1440×900`, `1366×768`, `768×1024`, `390×844`, `360×800`) | **BLOCKED** (Chrome remote debugging not enabled — manual browser inspection needed) |

---

## 5. Remaining Notes

- All core Stitch tokens (`#061542`, `#006A63`, `#F8F9FF`, `#0B1C30`, `#EFF4FF`, `#E5EEFF`, `#DCE9FF`, `#D3E4FE`, `#767680`, `#C6C5D0`, `#904D00`, `#BF0715`) and fonts (`Alata`, `Instrument Sans`, `Source Code Pro`, `Material Symbols Outlined`) are active without CDN Tailwind.
- External hero image hotlink from the Stitch export was intentionally replaced with a clean offline-safe live product preview card so the Landing Page never renders a broken image.
- Fake static user name `"Lakshmi Devi"` from the Stitch dashboard prototype was intentionally replaced with `"Your Document Dashboard"` backed by real session data.
