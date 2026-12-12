# Janasetu AI — Google Stitch UI Integration Report

> **Date:** 2026-12-12  
> **Architecture Rule:** Zero backend replacements, zero mock APIs, zero exposed secrets, zero unnecessary dependencies added.

## 1. Screens Implemented (All 11 Stitch Screens)

| # | Screen | Route | Source Component(s) | Status |
|---|---|---|---|---|
| 1 | Landing Page | `/` | `LandingPage.tsx`, `Navbar.tsx` | IMPLEMENTED AND TESTED (build + live API); visual browser check pending |
| 2 | Dashboard | `/dashboard` | `Dashboard.tsx` inside `AppShell` | IMPLEMENTED AND TESTED (build + live API); visual browser check pending |
| 3 | Document Upload | `/upload` | **New** `UploadPage.tsx` reusing `UploadDropzone`, `CameraScannerModal` | IMPLEMENTED, NOT FULLY TESTED (live physical webcam requires manual browser permission) |
| 4 | Document Workspace | `/workspace/:docId` | `DocumentWorkspace.tsx`, `DocumentViewer.tsx` | IMPLEMENTED AND TESTED (API + OCR + Gemini + RAG verified) |
| 5 | Voice AI Assistant | `/voice-assistant` | **New** `VoiceAssistantPage.tsx` reusing `ActiveDocBar`, `VoiceAssistantPanel`, `DocumentViewer` | IMPLEMENTED, NOT FULLY TESTED (Sarvam `bulbul:v4-flash` audio verified via backend; mic/speaker subjective listening requires browser) |
| 6 | Ask AI | `/ask-ai` | **New** `AskAIPage.tsx` reusing `ActiveDocBar`, `ChatPanel`, `DocumentViewer` | IMPLEMENTED AND TESTED (RAG citations verified via backend) |
| 7 | Eligibility Checker | `/eligibility` | **New** `EligibilityPage.tsx` reusing `ActiveDocBar`, `EligibilityPanel` | IMPLEMENTED AND TESTED (API verified) |
| 8 | Action Planner | `/action-planner` | **New** `ActionPlannerPage.tsx` reusing `ActiveDocBar`, `ActionPlanPanel` | IMPLEMENTED AND TESTED (API verified) |
| 9 | Risk Analysis | `/risk-analysis` | **New** `RiskAnalysisPage.tsx` reusing `ActiveDocBar`, `RisksPanel` | IMPLEMENTED AND TESTED (API verified) |
| 10 | Document Comparison | `/document-comparison` | **New** `DocumentComparisonPage.tsx` reusing `ActiveDocBar`, `ComparePanel` | IMPLEMENTED AND TESTED (`v1` vs `v2` API verified) |
| 11 | Settings | `/settings` | `SettingsPage.tsx` inside `AppShell` | IMPLEMENTED AND TESTED (build + live `/health` & `/voice/capabilities`) |

## 2. Existing Components Reused

- `UploadDropzone`, `CameraScannerModal`, `DocumentViewer`, `VoiceAssistantPanel`, `ChatPanel`, `OverviewPanel`, `EligibilityPanel`, `ActionPlanPanel`, `RisksPanel`, `ComparePanel`, `LanguageSelector`, `StatusBanner`, `Navbar`.
- All 3 Zustand stores (`documentStore`, `conversationStore`, `voiceStore`) and all API service modules (`api.ts`, `documentService.ts`, `voiceService.ts`).

## 3. New Components & Pages Created

- `frontend/src/components/layout/AppShell.tsx` — Persistent `260px` desktop sidebar (`#FFFFFF` with `#061542` active pill), active document context pill, grouped nav links, Simple Mode toggle, Gemini/OCR status pill, mobile slide-out drawer, and mobile bottom 4-tab quick nav.
- `frontend/src/components/common/ActiveDocBar.tsx` — Shared document selector, **Analyze Document** trigger, **Open Workspace** shortcut, and **Upload New** CTA preventing lost context across all standalone AI routes.
- 7 dedicated route pages: `UploadPage.tsx`, `VoiceAssistantPage.tsx`, `AskAIPage.tsx`, `EligibilityPage.tsx`, `ActionPlannerPage.tsx`, `RiskAnalysisPage.tsx`, `DocumentComparisonPage.tsx`.
- Planning doc: `docs/STITCH_INTEGRATION_PLAN.md`.

## 4. Design-System Changes

- Loaded Google Fonts in `frontend/index.html`: **Alata** (headings), **Instrument Sans** (body & controls), **Source Code Pro** (`tabular-nums` numbers/dates), plus **Noto Sans Telugu** and **Noto Sans Devanagari**.
- Updated `frontend/tailwind.config.js` with exact Stitch tokens (`primary: #061542`, `secondary: #006A63`, `surface: #F8F9FF`, `surface-low: #EFF4FF`, `surface-container: #E5EEFF`, `outline-variant: #C6C5D0`, `danger: #BF0715`, `caution: #904D00`) and harmonized legacy aliases.
- Updated `frontend/src/index.css` with flat `.stitch-card` / `.stitch-inset` utilities (no decorative glassmorphism), `prefers-reduced-motion` support, and accessibility text scaling (`normal` / `large` / `xlarge`).

## 5. Backend Changes

- **None required** for Stitch integration. All existing FastAPI routes, Gemini AI (`gemini-2.5-flash`), RAG retrieval, Tesseract OCR (`v5.5.3`, `eng+hin+tel`), Sarvam Bulbul V4 Flash TTS, and ephemeral session privacy controls remain intact.

## 6. Build & Test Verification

- **Frontend (`npm run build`):** `tsc && vite build` **PASSED (0 errors)** — `dist/assets/index-RKeQMLKE.js` (`101.31 kB` gzipped), `dist/assets/index-CYfVcaUJ.css` (`7.72 kB` gzipped).
- **Backend (`python -m pytest -v`):** **14 / 14 PASSED** (`13.28s`), zero regressions.
- **No new npm or Python dependencies installed.**

## 7. Accessibility & Responsive Design Improvements

- Minimum `44px` touch targets on sidebar, mobile drawer, header, and bottom quick-nav links.
- Added **Text Size** control (`Normal | Large | Extra Large`) in Settings, persisted via `localStorage`.
- Separated **Preferred Explanation Language** from **Voice Output** persona selection in Settings.
- Desktop (`1280px+`): persistent `260px` sidebar + fluid `1360px` max-width content area.
- Mobile (`< 1024px`): compact top bar + slide-out drawer + fixed 4-tab bottom navigation (`Home`, `Upload`, `Voice`, `Ask AI`).

## 8. Known Limitations & Manual Verification Items

- **Automated browser visual check (BLOCKED in this environment):** Chrome remote debugging is not enabled (`DevToolsActivePort` missing), so visual inspection across all 5 viewport sizes (`1440×900`, `1366×768`, `768×1024`, `390×844`, `360×800`), browser console checks, live mic/camera permission prompts, and subjective Telugu audio playback require a manual click-through at `http://localhost:5173`.
- **Tribal languages (Gondi & Lambadi):** Honestly unsupported by Sarvam TTS and browser SpeechSynthesis; text/glossary assistance only.
