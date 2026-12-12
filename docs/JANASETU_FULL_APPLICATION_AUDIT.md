# Janasetu AI — Full Application Architecture Audit

**Date:** 2026-12-12  
**Location:** `E:\projects\janasetu AI`  
**Event:** Edvinci AI Hackathon 2026 (PS-03 — AI for Local Communities)

---

## 1. Architecture Overview

- **Frontend (`frontend/`):** React 18 + TypeScript + Vite 6 + Tailwind CSS v3 (`darkMode: 'class'`) + Zustand 5 + React Router 7 + Lucide React + Material Symbols Outlined.
  - **Shared Layout:** `AppShell.tsx` (`260px` desktop sidebar using `.sidebar-surface`, mobile drawer, bottom nav).
  - **All 11 Screens:**
    1. Landing Page (`LandingPage.tsx`)
    2. Dashboard (`Dashboard.tsx`)
    3. Document Upload (`DocumentUploadPage.tsx` + `UploadDropzone.tsx` + `CameraScannerModal.tsx`)
    4. Document Workspace (`DocumentWorkspace.tsx` + `DocumentViewer.tsx`)
    5. Voice Assistant (`VoiceAssistantPage.tsx` + `VoiceAssistantPanel.tsx` + `TextReadingPanel.tsx`)
    6. Ask AI (`AskAIPage.tsx` + 5 modular chat components)
    7. Eligibility Checker (`EligibilityPage.tsx` + `EligibilityPanel.tsx`)
    8. Action Planner (`ActionPlannerPage.tsx` + `ActionPlanPanel.tsx` + `AddTaskModal.tsx`)
    9. Risk Analysis (`RiskAnalysisPage.tsx` + `RisksPanel.tsx`)
    10. Document Comparison (`DocumentComparisonPage.tsx` + `ComparePanel.tsx`)
    11. Settings (`SettingsPage.tsx`)
  - **Zustand Stores:** `documentStore.ts`, `voiceStore.ts`, `actionPlanStore.ts` (`localStorage`), `themeStore.ts` (`localStorage` + `prefers-color-scheme`).
  - **Services:** `apiClient.ts`, `documentService.ts`, `voiceService.ts`, `speechProviders.ts`.

- **Backend (`backend/`):** FastAPI + Pydantic v2 + PyMuPDF (`fitz`) + Tesseract OCR (`pytesseract`, `v5.5.3.20260724`, `eng+tel+hin`) + Gemini API (`gemini-2.5-flash` via `x-goog-api-key` header) + Sarvam AI Bulbul V4 Flash (`bulbul:v4-flash`) + BM25/TF-IDF local retrieval + ephemeral in-memory `EphemeralStore` with TTL pruning (`SESSION_TTL_MINUTES=120`).
  - **Routers (`/api/v1`):** `documents.py`, `analysis.py`, `chat.py`, `voice.py`, `languages.py`.
  - **Root Endpoints:** `GET /health`, `GET /`, `GET /docs`.

- **Deployment Configuration:**
  - `render.yaml` (free-tier Python web service; updated in this audit to include `SARVAM_API_KEY`, `OCR_ENABLED`, `TESSERACT_LANG`).
  - `netlify.toml` (SPA build from `frontend/dist` with `/* -> /index.html` 200 redirect).
  - `.env.example` (updated in this audit to document `SARVAM_API_KEY`, `TESSERACT_LANG`, `OCR_ENABLED`).

---

## 2. Known Architectural Limitations

1. **In-Memory Ephemeral Store:** Documents and conversations live in process memory (`EphemeralStore`) and clear on server restart or TTL expiration. Action Planner custom tasks persist in browser `localStorage`.
2. **Session Ownership Check Gap:** `GET /api/v1/documents/{doc_id}`, `/preview`, `/search`, `/compare`, and `DELETE /{doc_id}` do not currently validate `X-Session-Id` against `doc.session_id`. Only `GET /api/v1/documents` filters by `x_session_id`.
3. **Document Comparison Page Citations:** `DocumentCompareResponse` returns field-level `key_differences`, `date_changes`, `amount_changes`, and `unchanged_highlights`, but not page-level citations. The UI honestly discloses this.
4. **Speech Recognition:** Uses browser `SpeechRecognition` (Chrome/Edge); no Sarvam STT integration is implemented or claimed.
5. **Embeddings Fallback:** `text-embedding-004:batchEmbedContents` returns `404` on the configured key/region, so retrieval uses local `bm25_tfidf` cleanly.
