# Janasetu AI

> **Every Document Understood. Every Voice Heard.**
>
> *Edvinci AI Hackathon 2026 — Problem Statement PS-03: AI for Local Communities*

Janasetu AI is a multilingual, voice-first document understanding platform built to help rural and tribal communities understand complicated official documents (government notifications, scholarships, welfare schemes, bank notices, insurance policies, and legal notices) in simple language.

## Signature Features

1. **Interruptible Voice-First AI Assistant** — Speaks document explanations aloud using a proper conversation state machine (`IDLE → EXPLAINING → PAUSED → LISTENING → THINKING → ANSWERING → WAITING`), saves the exact narration segment before interruption, answers spoken questions from the document, and resumes from the **exact sentence** when the user says **"CONTINUE"**.
2. **Evidence-Backed RAG Q&A** — Multi-page hybrid retrieval (Gemini dense embeddings + pure-Python BM25/TF-IDF fallback). Every answer cites page and paragraph numbers; clicking any citation highlights the original paragraph in the Document Viewer.
3. **Honest Multilingual Support** — Full AI explanation and simple-language rewriting for **English**, **Telugu**, and **Hindi**, plus experimental glossary-backed text support for **Gondi** and **Lambadi** (explicitly disclosing that native browser speech is not yet available for those tribal languages).
4. **Eligibility Checker** — Extracts criteria from the document, lets users enter their details, and classifies each condition as `met`, `unmet`, or `unknown` with official disclaimers.
5. **Smart Action Planner & Deadline Calendar** — Generates step-by-step checklists, progress tracking, required certificates, reminder-ready dates, and one-click voice reading for each step.
6. **Risk & Penalty Detection** — Surfaces penalties, obligations, restrictions, and consequences with severity badges and source citations.
7. **Document Comparison** — Compare two notifications side-by-side to spot changed income limits, extended deadlines, and updated amounts.
8. **Accessibility & Privacy First** — Simple Mode (larger text/buttons), High Contrast Mode, explicit upload consent, ephemeral in-memory storage, zero document content logging, and one-click session deletion.

## Project Structure

```text
janasetu AI/
├── backend/
│   ├── app/
│   │   ├── api/v1/          # documents, analysis, chat, voice, languages
│   │   ├── core/            # config, security & privacy-safe logging
│   │   ├── schemas/         # Pydantic models
│   │   ├── services/        # PDF, OCR, Gemini AI, RAG retrieval, voice, compare, sample docs
│   │   ├── tests/           # pytest suite
│   │   └── main.py          # FastAPI entrypoint
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/      # layout, common, upload, document, voice, chat, analysis, checklist
│   │   ├── pages/           # LandingPage, Dashboard, DocumentWorkspace, SettingsPage
│   │   ├── services/        # api, documentService, voiceService
│   │   ├── stores/          # documentStore, conversationStore, voiceStore (Zustand)
│   │   └── types/
│   └── package.json
├── docs/API.md
├── samples/                 # Auto-generated demo scholarship PDFs (v1 & v2)
├── render.yaml              # Free-tier backend deployment
└── netlify.toml             # Free-tier frontend deployment
```

## Quick Start (Local)

### 1. Configure Backend Environment (Optional for upload/preview/search; required for AI)

Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/), then:

```powershell
Copy-Item backend\.env.example backend\.env
# Edit backend\.env and set GEMINI_API_KEY=your_key_here
```

> **Honesty guarantee:** If `GEMINI_API_KEY` is missing, Janasetu AI shows a clear configuration error (`HTTP 503`) and never returns fabricated AI answers.

### 2. Run Backend

```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

- API docs: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/health

### 3. Run Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

- Open: http://localhost:5173

### 4. Run Tests

```powershell
cd backend
python -m pytest -v
```

```powershell
cd frontend
npm run build
```

## Demo Walkthrough

1. Open http://localhost:5173 and click **Try Live Scholarship Demo** (loads `Tribal_Scholarship_Notification_2026.pdf`).
2. Select **English**, **Telugu**, or **Hindi** and click **Analyze Document**.
3. On **Voice AI**, click **Explain Aloud** to hear the spoken walkthrough.
4. Click **Interrupt & Ask** and ask *"What is the last date to apply?"* — watch the exact narration position get bookmarked, the cited paragraph highlight on the left, and the AI speak the answer.
5. Say or type **"CONTINUE"** to resume the explanation from the exact sentence where you interrupted.
6. Switch to **Eligibility**, **Action Plan**, **Risks**, and **Compare** (click **Load Revised Sample (v2)** to see changed income limits and extended deadlines).

## Optional OCR Setup

For scanned PDFs and JPG/PNG photos, install [Tesseract OCR](https://github.com/tesseract-ocr/tesseract) and optionally set `TESSERACT_CMD` in `backend/.env`. If not installed, the backend reports OCR availability gracefully.

## Free-Tier Deployment

- **Backend**: Deploy `backend/` using `render.yaml` on Render Free Tier (set `GEMINI_API_KEY` and `CORS_ORIGINS`).
- **Frontend**: Deploy `frontend/` using `netlify.toml` on Netlify (set `VITE_API_BASE_URL` to your Render backend URL).

## Disclaimer

Janasetu AI provides simplified informational explanations derived strictly from the uploaded document. It is not legal, financial, or medical advice and does not guarantee official eligibility or benefits.
