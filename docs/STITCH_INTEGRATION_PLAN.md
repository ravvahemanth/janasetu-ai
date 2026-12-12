# Janasetu AI — Google Stitch UI Integration Plan

> **Status:** Stage 1 complete — proceeding directly to implementation.  
> **Rule:** Google Stitch HTML exports are the **visual design reference**; the existing React + TypeScript + FastAPI application is the **functional source of truth**.

## 1. Existing Application Architecture

- **Frontend:** `frontend/` — React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router 7, Zustand 5, Lucide React.
- **Backend:** `backend/` — FastAPI (running at `http://127.0.0.1:8000`), PyMuPDF, Tesseract OCR v5.5.3 (`eng+hin+tel`), Gemini AI (`gemini-2.5-flash`), BM25/TF-IDF RAG retrieval, Sarvam AI Bulbul V4 Flash Neural TTS (`bulbul:v4-flash`), ephemeral in-memory session store.
- **State Stores:**
  - `useDocumentStore` — documents, current document, analysis cache, selected language/dialect, Simple Mode, High Contrast, text scale, page & highlight target.
  - `useConversationStore` — RAG Q&A messages, citations, follow-ups, recent conversations.
  - `useVoiceStore` — Sarvam Neural TTS (`HTMLAudioElement` playback + session blob cache), browser fallback guard, `SpeechRecognition`, voice state machine (`IDLE → EXPLAINING → PAUSED → LISTENING → THINKING → ANSWERING → WAITING`), exact segment resume bookmarking.

## 2. Stitch Export Inventory (11 Screens + Design System)

| # | Stitch Folder | Format | Target Route | Existing React Component / Page | Integration Approach |
|---|---|---|---|---|---|
| 1 | `landing_page/code.html` | Tailwind HTML | `/` | `LandingPage.tsx` | Restyle with Stitch design tokens (`Alata` + `Instrument Sans`, `#061542`, `#006A63`, `#F8F9FF`), crisp flat cards, no glassmorphism. Preserve Demo CTA & real `/languages` status. |
| 2 | `dashboard/code.html` | Tailwind HTML | `/dashboard` | `Dashboard.tsx` | Render inside persistent `AppShell` (`260px` desktop sidebar + mobile drawer/bottom nav). Wire real documents, conversations, OCR status, and language picker. |
| 3 | `document_upload/code.html` | Tailwind HTML | `/upload` | **New** `UploadPage.tsx` reusing `UploadDropzone` + `CameraScannerModal` | Dedicated clean upload & live camera scanner page with real 15 MB/PDF/JPG/PNG validation, consent, and OCR status. |
| 4 | `document_workspace/code.html` | Tailwind HTML | `/workspace/:docId` | `DocumentWorkspace.tsx` + `DocumentViewer.tsx` | Keep split workspace with Stitch surface stepping, page-by-page OCR/text status strip, evidence highlighting, and quick links to all AI modules. |
| 5 | `voice_ai_assistant/code.html` | Tailwind HTML | `/voice-assistant` | **New** `VoiceAssistantPage.tsx` reusing `VoiceAssistantPanel` | Dedicated full-screen voice-first studio connected to active doc & Sarvam Bulbul V4 Flash (`te-IN`, `hi-IN`, `en-IN`). |
| 6 | `ask_ai/code.html` | Tailwind HTML | `/ask-ai` | **New** `AskAIPage.tsx` reusing `ChatPanel` | Dedicated RAG Q&A view with active document switcher, citations, missing-info honesty, and voice input. |
| 7 | `eligibility_checker/code.html` | Tailwind HTML | `/eligibility` | **New** `EligibilityPage.tsx` reusing `EligibilityPanel` | Dedicated eligibility checker preserving met/unmet/unknown logic and official disclaimer. |
| 8 | `action_planner/code.html` | Tailwind HTML | `/action-planner` | **New** `ActionPlannerPage.tsx` reusing `ActionPlanPanel` | Dedicated checklist & deadline calendar view connected to real extracted action plans. |
| 9 | `risk_analysis/code.html` | Tailwind HTML | `/risk-analysis` | **New** `RiskAnalysisPage.tsx` reusing `RisksPanel` | Dedicated severity-sorted warnings/penalties view with source citations and legal/financial disclaimer. |
| 10 | `document_comparison/code.html` | Tailwind HTML | `/document-comparison` | **New** `DocumentComparisonPage.tsx` reusing `ComparePanel` | Dedicated two-document diff screen with real `/documents/compare` integration and Load Revised Sample (v2). |
| 11 | `settings/code.html` | Tailwind HTML | `/settings` | `SettingsPage.tsx` | Restyle with Stitch tokens. Keep independent Explanation Language & Voice Output Language, Sarvam speaker picker + preview, Accessibility (Simple Mode, High Contrast, Text Size), OCR status, Privacy/Session clear, and Community Glossary. |

## 3. Shared Design-System & Layout Architecture

- **Typography (`index.html` + `tailwind.config.js`):** Load Google Fonts `Alata`, `Instrument Sans`, `Source Code Pro`, `Noto Sans Telugu`, and `Noto Sans Devanagari`.
- **Tokens (`tailwind.config.js` + `index.css`):** Add exact Stitch semantic tokens (`primary: #061542`, `secondary: #006A63`, `surface: #F8F9FF`, `surface-low: #EFF4FF`, `surface-container: #E5EEFF`, `outline-variant: #C6C5D0`, `error: #BF0715`, `warning: #904D00`). Remove decorative glassmorphism/backdrop blurs per Stitch guidelines.
- **Persistent Shell (`AppShell.tsx`):**
  - Shown on all app routes (`/dashboard`, `/upload`, `/workspace/:docId`, `/voice-assistant`, `/ask-ai`, `/eligibility`, `/action-planner`, `/risk-analysis`, `/document-comparison`, `/settings`).
  - Desktop (`>= 1024px`): fixed/sticky `260px` sidebar with Janasetu branding, active document context pill, grouped nav links, Simple Mode toggle, and AI/OCR status indicators.
  - Mobile (`< 1024px`): compact top bar with menu drawer trigger + bottom quick bar for the 4 core actions (`Home`, `Upload`, `Voice`, `Ask`).
  - Landing Page (`/`) uses a clean full-width public header & footer without the workspace sidebar.
- **Reusable Active-Doc Guard (`ActiveDocBar.tsx`):** Lets standalone module pages (`/voice-assistant`, `/ask-ai`, `/eligibility`, `/action-planner`, `/risk-analysis`, `/document-comparison`) switch between uploaded documents, run **Analyze Document** if missing, or jump directly to `/upload` with zero lost context.

## 4. API & Backend Preservation

No backend replacement or duplicate endpoints. Every screen maps directly to existing FastAPI endpoints:
- `GET /health`, `GET /api/v1/documents/ocr-status`
- `POST /api/v1/documents/upload`, `POST /api/v1/documents/upload-pages`, `POST /api/v1/documents/load-sample`, `GET /api/v1/documents`, `GET /api/v1/documents/{id}`, `GET /api/v1/documents/{id}/preview`, `POST /api/v1/documents/{id}/search`, `POST /api/v1/documents/compare`, `DELETE /api/v1/documents/{id}`, `DELETE /api/v1/documents/session/clear`
- `POST /api/v1/analysis/{id}/analyze`, `POST /api/v1/analysis/{id}/eligibility-check`, `GET /api/v1/analysis/{id}/calendar`, `GET /api/v1/analysis/{id}/report`, `POST /api/v1/analysis/translate`
- `POST /api/v1/chat/ask`, `GET /api/v1/chat/conversations`
- `GET /api/v1/voice/capabilities`, `GET /api/v1/voice/speakers`, `POST /api/v1/voice/synthesize`, `POST /api/v1/voice/preview`, `GET /api/v1/voice/{id}/narration`
- `GET /api/v1/languages`, `GET /api/v1/languages/glossary`, `POST /api/v1/languages/feedback`

## 5. Risks & Mitigations

- **Context loss across routes:** Mitigated by keeping active document ID in `useDocumentStore` (persisted via `currentDoc` and URL `/workspace/:docId`) and rendering `ActiveDocBar` on standalone module pages.
- **Independent explanation vs. voice language:** Add `voiceLanguage` state in `useVoiceStore` (defaulting to explanation language when changed only if user wants sync, or configurable independently in Settings).
- **Large bundle / unnecessary dependencies:** Reuse existing `lucide-react` icons instead of downloading extra icon packs or UI libraries.

## 6. Testing Plan

1. Frontend `tsc && vite build` (zero TypeScript/build errors).
2. Backend `python -m pytest -v` (all 14 tests passing, zero regressions).
3. Verify live server responses for `/health`, `/api/v1/documents/ocr-status`, `/api/v1/voice/capabilities`, and end-to-end sample workflow.
4. Generate `docs/STITCH_INTEGRATION_REPORT.md` with honest verification statuses.
