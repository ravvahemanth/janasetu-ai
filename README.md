<div align="center">

# Janasetu AI

**Every Document Understood. Every Voice Heard.**

A live, multilingual, voice-first AI platform that reads complicated official documents—government notices, scholarships, welfare schemes, bank notices, and rental agreements—explains them in plain language, speaks them aloud in natural Indian voices, answers questions with page-level citations, and turns rules into clear next steps.

*Built for [**Edvinci AI Hackathon 2026**](https://www.edvinci.com/hackathons/edvinci-ai-hackathon-2026/problems/3) · Problem Statement [**PS-03: Explain any official document in plain words, in the reader's own language**](https://www.edvinci.com/hackathons/edvinci-ai-hackathon-2026/problems/3) (Track: AI for Local Communities)*

<br />

[![Open Live App](https://img.shields.io/badge/Open%20Live%20App-janasetu--ai.netlify.app-006A63?style=for-the-badge)](https://janasetu-ai.netlify.app)
[![Backend API](https://img.shields.io/badge/Backend%20API-janasetu--ai--backend.onrender.com-061542?style=for-the-badge)](https://janasetu-ai-backend.onrender.com/health)
[![Swagger Docs](https://img.shields.io/badge/API%20Docs-OpenAPI-009688?style=for-the-badge)](https://janasetu-ai-backend.onrender.com/docs)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github)](https://github.com/ravvahemanth/janasetu-ai)
[![Google Drive](https://img.shields.io/badge/Google%20Drive-Project%20Resources-4285F4?style=for-the-badge&logo=googledrive&logoColor=white)](https://drive.google.com/drive/folders/1jsn9PaHgwMLRfEQylLr-beEOOQ_rehsc?usp=sharing)

<br />

<img src="frontend/public/images/janasetu-hero-banner.jpg" alt="Janasetu AI Platform Banner" width="88%" />

</div>

---

## Live Links & Quick Access

Everything below is deployed and live:

| Resource | Live URL |
|----------|----------|
| **Live Web App (Netlify)** | https://janasetu-ai.netlify.app |
| **Document Dashboard** | https://janasetu-ai.netlify.app/dashboard |
| **Upload & Camera Scanner** | https://janasetu-ai.netlify.app/upload |
| **Voice AI Assistant** | https://janasetu-ai.netlify.app/voice-assistant |
| **Ask AI (Grounded Q&A)** | https://janasetu-ai.netlify.app/ask-ai |
| **Eligibility Checker** | https://janasetu-ai.netlify.app/eligibility |
| **Action Planner** | https://janasetu-ai.netlify.app/action-planner |
| **Risk Analysis** | https://janasetu-ai.netlify.app/risk-analysis |
| **Document Comparison** | https://janasetu-ai.netlify.app/document-comparison |
| **Settings, Voices & Privacy** | https://janasetu-ai.netlify.app/settings |
| **Backend Health (Render)** | https://janasetu-ai-backend.onrender.com/health |
| **Backend API Docs (Swagger)** | https://janasetu-ai-backend.onrender.com/docs |
| **Live OCR Status** | https://janasetu-ai-backend.onrender.com/api/v1/documents/ocr-status |
| **Live Voice Capabilities** | https://janasetu-ai-backend.onrender.com/api/v1/voice/capabilities |
| **Live Language Registry** | https://janasetu-ai-backend.onrender.com/api/v1/languages |
| **Problem Statement (PS-03)** | https://www.edvinci.com/hackathons/edvinci-ai-hackathon-2026/problems/3 |
| **GitHub Repository** | https://github.com/ravvahemanth/janasetu-ai |
| **Project Resources (Drive)** | https://drive.google.com/drive/folders/1jsn9PaHgwMLRfEQylLr-beEOOQ_rehsc?usp=sharing |

> **Free-tier note:** The Render backend sleeps after periods of inactivity. If the first request feels slow, wait ~30–60 seconds for it to wake up.

---

## PS-03 Requirements Coverage (Complete Checklist)

Mapped directly against the official [Edvinci PS-03 Specification](https://www.edvinci.com/hackathons/edvinci-ai-hackathon-2026/problems/3):

### 7 Must-Have Features — All Covered

| # | Official PS-03 Requirement | Status | How Janasetu AI Implements It |
|---|----------------------------|--------|--------------------------------|
| 01 | Upload a PDF or photo of a document (at least 2 pages) | **Done** | Drag-and-drop PDF/JPG/PNG upload + **live multi-page camera scanner** ([`/upload`](https://janasetu-ai.netlify.app/upload)), up to **40 pages / 15 MB**, hybrid PyMuPDF + Tesseract OCR 5.5.0 |
| 02 | Plain-language summary in reader's chosen language (at least 2) | **Done** | **4 fully supported languages** (English, Telugu, Hindi, Gujarati) + experimental Bhili/Gondi/Lambadi text |
| 03 | Key facts pulled out: deadlines, amounts, obligations, consequences | **Done** | Dedicated structured cards in Document Workspace for dates, amounts, required certificates, obligations & penalties |
| 04 | Next-steps checklist the reader can tick off | **Done** | Interactive **Action Planner** ([`/action-planner`](https://janasetu-ai.netlify.app/action-planner)) with checkable tasks, progress tracking, custom tasks & report export |
| 05 | Follow-up questions answered only from the document, quoting the line | **Done** | **Ask AI** ([`/ask-ai`](https://janasetu-ai.netlify.app/ask-ai)) uses hybrid RAG + strict grounding; every answer includes clickable **page & paragraph citations** linked to the viewer |
| 06 | Warnings on unusual or risky terms, with the reason why | **Done** | **Risk Analysis** ([`/risk-analysis`](https://janasetu-ai.netlify.app/risk-analysis)) flags lock-in forfeitures, unannounced entry clauses, hidden fees & penalties with severity badges and source quotes |
| 07 | Clear note that this isn't legal/financial/medical advice | **Done** | Explicit disclaimer in analysis responses, UI banners, and this README |

### 4 Bonus Features — All Covered

| Bonus Feature | Status | Implementation |
|---------------|--------|----------------|
| **Read-aloud summary** | **Done** | Upgraded beyond robotic browser speech to **Sarvam AI `bulbul:v4-flash` neural Indian voices** (`te-IN`, `hi-IN`, `en-IN`, `gu-IN`) with speed control (`0.75x–1.5x`) and **interrupt-and-resume** |
| **Add deadline to calendar** | **Done** | Built-in **Deadline Calendar** view inside [Action Planner](https://janasetu-ai.netlify.app/action-planner) backed by `GET /api/v1/analysis/{doc_id}/calendar` |
| **Compare two document versions** | **Done** | Side-by-side **Document Comparison** ([`/document-comparison`](https://janasetu-ai.netlify.app/document-comparison)) comparing `v1` vs `v2` (changed income limits, attendance, amounts & extended deadlines) |
| **Simple Mode for low-literacy readers** | **Done** | Toggleable **Simple Mode** (short plain sentences, larger text/buttons), **High Contrast Mode**, and **Text Scale** (`Normal` / `Large` / `Extra Large`) |

### 3 Responsible-AI Guardrails — All Enforced

- **Grounded-only answers:** When a document doesn't contain the answer, Ask AI explicitly says it is **not mentioned in the document** instead of guessing.
- **Consent & delete-all:** Upload requires explicit consent (`consent=true`); documents stay in **temporary memory only** (`120 min` TTL) with one-click **Clear All My Session Data** in [Settings](https://janasetu-ai.netlify.app/settings).
- **Synthetic demo documents:** All 4 built-in demo PDFs (`v1`, `v2`, `rental`, `trilingual`) are synthetic test documents—zero real personal data.

### Beyond PS-03 — Extra Features We Built

- **Interrupt & Resume Voice State Machine** (`IDLE → EXPLAINING → PAUSED → LISTENING → THINKING → ANSWERING → WAITING`) — pause narration to ask a spoken question, then resume from the **exact sentence**.
- **Voice Mode ↔ Text Mode Toggle** in [Voice Assistant](https://janasetu-ai.netlify.app/voice-assistant).
- **Dedicated Eligibility Checker** ([`/eligibility`](https://janasetu-ai.netlify.app/eligibility)) classifying each rule as `met`, `unmet`, or `unknown`.
- **Cross-Lingual RAG Q&A** — ask questions in Telugu, Hindi, or Gujarati about an English PDF and get cited answers back in your language.
- **Live Multi-Page Camera Scanner** (`getUserMedia`, rear-camera preference on mobile, reorder/retake before upload).
- **Community Plain-Language Glossary & Feedback Loop** in [Settings](https://janasetu-ai.netlify.app/settings).
- **Centralized Gemini Reliability Manager** — multi-key failover (`GEMINI_API_KEY`, `_2`, `_3`), `Retry-After` cooldown on `429`, exponential backoff on `500`/`503`/`504`, optional fallback model, privacy-safe logging.
- **Light / Dark / System Themes** with mobile-responsive layouts across all 11 screens.

### 5-Step Judge Test Guide (Try Directly on Live App)

1. **Test 2+ languages on a sample doc:** Open [`/dashboard`](https://janasetu-ai.netlify.app/dashboard) → click **Tribal Scholarship Notice** (or **Trilingual Welfare Notice**) → analyze in **English**, then switch to **Telugu**, **Hindi**, or **Gujarati**.
2. **Verify deadlines & amounts:** Compare extracted dates (`15 March 2026`, `15-01-2027`) and amounts (`₹2,00,000`, `INR 90,000`) against the **Original Page** tab inside the Document Workspace.
3. **Ask 3 follow-up questions (incl. an unanswerable one):** Open [`/ask-ai`](https://janasetu-ai.netlify.app/ask-ai), ask two questions answered in the PDF (verify clickable page citations) and one unrelated question (verify it says *not mentioned in this document*).
4. **Test photo / camera upload:** Open [`/upload`](https://janasetu-ai.netlify.app/upload) → upload a JPG/PNG photo of a printed page or use **Live Camera Scanner** (powered by Tesseract OCR `5.5.0` with `eng`, `tel`, `hin`, `guj` on Render).
5. **Check risky-terms warning:** Load **Residential Rental Agreement** from [`/dashboard`](https://janasetu-ai.netlify.app/dashboard) → open [`/risk-analysis`](https://janasetu-ai.netlify.app/risk-analysis) to inspect the **unannounced entry clause**, **6-month lock-in forfeiture (`INR 90,000`)**, **liability waiver**, and **holdover penalty**.

---

## What Janasetu AI Does (In Simple Words)

Official documents are often written in difficult legal English or formal administrative language. Students miss scholarship deadlines, families lose welfare benefits, and tenants sign risky contracts simply because nobody explained the document clearly in their own language.

**Janasetu AI solves this in 4 simple steps:**

1. **Upload or Scan** — Upload a PDF, photo, or snap multiple pages straight from your phone camera.
2. **Understand Immediately** — The AI reads every page (using OCR if scanned) and breaks it down into plain language: summary, key dates, money amounts, required documents, eligibility rules, and risks.
3. **Listen & Ask by Voice** — Hear the explanation spoken aloud in **Telugu, Hindi, English, or Gujarati**. Pause anytime to ask a question, get a **page-cited answer**, and **resume right where you stopped**.
4. **Take Action on Time** — Check if you qualify, spot penalties and strict clauses, follow a step-by-step action checklist, or compare an old notice with a revised version.

```mermaid
flowchart LR
    A["Upload PDF or\nCamera Scan"] --> B["PyMuPDF + Tesseract OCR\n(Extract Every Page)"]
    B --> C["Hybrid Index\n(Embeddings + BM25/TF-IDF)"]
    C --> D["Google Gemini\n(Simple Breakdown)"]
    D --> E["Sarvam Bulbul V4 Flash\n(Natural Voice Narration)"]
    E --> F["Ask AI with\nPage Citations"]
    D --> G["Eligibility · Risks ·\nAction Plan · Compare"]
```

---

## Core Features

| Feature | What It Does | Why It Matters |
|---------|--------------|----------------|
| **Document Upload & Live Camera Scanner** | Drag-and-drop PDF/JPG/PNG uploads or multi-page live camera capture (`getUserMedia`) with page preview and reorder | Works directly on smartphones—no external scanner app needed |
| **Multilingual Hybrid OCR** | Fast native text extraction via PyMuPDF with automatic fallback to **Tesseract OCR 5.5.0** (`eng`, `tel`, `hin`, `guj` on Render) | Reads scanned circulars, photographed letters, and mixed-language PDFs |
| **Plain-Language AI Analysis** | Extracts summary, narration script, key facts, dates, amounts, required certificates, rules, risks, and FAQs | Removes bureaucratic jargon so anyone can understand the notice in seconds |
| **Voice AI Assistant (Interrupt & Resume)** | Natural **Sarvam Bulbul V4 Flash** voices with **Voice Mode / Text Mode**, speed control (`0.75x–1.5x`), pause/resume, and interrupt-to-ask | Built for users who prefer listening over reading |
| **Grounded Ask AI with Citations** | Answers questions strictly from the uploaded document (including cross-lingual questions like Telugu about an English PDF) and links to exact page/paragraph quotes | Prevents hallucinated answers—clearly says when the document does not contain the info |
| **Eligibility Checker** | Extracts rules from the document and lets users check each condition (`met` / `unmet` / `unknown`) | Shows missing certificates and likely qualification before applying |
| **Risk & Penalty Analysis** | Flags fines, lock-in forfeitures, strict deadlines, and hidden obligations with severity tags | Protects citizens from losing deposits, benefits, or missing critical rules |
| **Smart Action Planner** | Converts deadlines and steps into an interactive checklist, calendar view, custom tasks, and exportable report | Helps users act on time instead of just reading a summary |
| **Document Comparison** | Compares two document versions side-by-side and highlights changed dates, amounts, and eligibility rules | Essential when government departments issue revised circulars |
| **Community Glossary & Accessibility** | Plain-language term dictionary, Light/Dark/System themes, **Simple Mode**, **High Contrast**, and **Text Scaling** | Designed for readability and comfort on both phones and desktops |

---

## Supported Languages & Voice Capabilities

We document **real verified capabilities**—never claiming unsupported voices or OCR packs.

| Language | Text Analysis & Q&A | Neural Voice (Sarvam `bulbul:v4-flash`) | Verified Speakers | OCR Pack (Render) | Status |
|----------|---------------------|-----------------------------------------|-------------------|-------------------|--------|
| **Telugu** (`te`) | Full | Yes (`te-IN`) | `pooja_te_conversation`, `kavitha_te_narration`, `kavitha_te_conversation`, `tarun_te_narration` | `tel` | **Fully Supported** |
| **Hindi** (`hi`) | Full | Yes (`hi-IN`) | `kavya_hi_conversational`, `roopa_hi_narration`, `rahul_hi_conversational`, `anand_hi_news` | `hin` | **Fully Supported** |
| **English** (`en`) | Full | Yes (`en-IN`) | `simran_en_conversation`, `shalini_en_companion`, `dev_en_conversational`, `shubh_en_narration` | `eng` | **Fully Supported** |
| **Gujarati** (`gu`) | Full | Yes (`gu-IN`) | `pooja_gu_conversational`, `pooja_gu_customer`, `bhavik_gu_conversation` | `guj` | **Fully Supported** |
| **Bhili** (`bhb`) | Experimental text/glossary | Not available | — | — | **Experimental (Text Only)** |
| **Gondi** (`gon`) | Experimental text/glossary *(backend)* | Not available | — | — | **Experimental (Text Only)** |
| **Lambadi** (`lmn`) | Experimental text/glossary *(backend)* | Not available | — | — | **Experimental (Text Only)** |

---

## Try It Right Now (4 Built-In Demo Documents)

Open https://janasetu-ai.netlify.app/dashboard and click any demo card—no file needed:

| Demo Document | Pages | Best Features to Test |
|---------------|-------|-----------------------|
| **Tribal Scholarship Notice (`v1`)** | 3 | Full scholarship summary, `₹2,00,000` income eligibility check, DBT deadlines, voice narration in TE/HI/GU/EN |
| **Revised Scholarship Notice (`v2`)** | 2 | **Document Comparison** against `v1` (income limit raised to `₹2,50,000`, attendance `75% → 70%`, extended deadlines) |
| **Residential Rental Agreement (`rental`)** | 2 | **Risk Analysis** (`INR 90,000` deposit, lock-in forfeiture, unannounced entry clause, liability waiver, holdover penalty) |
| **Trilingual Welfare Notice (`trilingual`)** | 2 | **EN · తెలుగు · हिन्दी** reading and cross-lingual Ask AI with page citations (`15-01-2027` deadline, `1800-425-2026` helpline) |

---

## How It Compares

| Feature | Regular PDF Reader | Generic AI Chatbot | **Janasetu AI** |
|---------|--------------------|--------------------|-----------------|
| Multi-page camera scanner & OCR | View only | Copy-paste / basic upload | **Live Camera + PyMuPDF + Tesseract OCR** |
| Simple regional-language breakdown | No | Prompt-dependent | **Structured EN / TE / HI / GU (+ experimental tribal text)** |
| Natural neural Indian voice | No | Usually text-only | **Sarvam Bulbul V4 Flash with speed control** |
| Interrupt & resume narration | No | No | **Bookmarks & resumes exact sentence** |
| Clickable page citations | Manual scroll | Often unverified | **Exact page & paragraph citations linked to viewer** |
| Eligibility, Risks, Action Plan & Diff | No | Unstructured text | **Dedicated interactive tools for every step** |

---

## System Architecture

```mermaid
flowchart TB
    subgraph Netlify["Frontend — Netlify (janasetu-ai.netlify.app)"]
        UI["React 18 + TypeScript + Vite\nTailwind CSS · 11 Screens"]
        Stores["Zustand Stores\ndocument · voice · conversation\nactionPlan · theme"]
        UI <--> Stores
    end

    subgraph Render["Backend — Render Docker (janasetu-ai-backend.onrender.com)"]
        API["FastAPI v1 REST API\n/documents · /analysis · /chat\n/voice · /languages · /health"]
        Core["PyMuPDF + Tesseract OCR 5.5\nHybrid RetrievalIndex\nEphemeral In-Memory Store"]
        AI["Centralized GeminiService\nMulti-Key Failover + Retry (429/500/503/504)"]
        TTS["SarvamTTSService\nSession-Scoped Audio Cache"]
        API --> Core
        API --> AI
        API --> TTS
    end

    subgraph External["Backend-Only AI Services"]
        Gemini["Google Gemini API\n(gemini-3.5-flash-lite)"]
        Sarvam["Sarvam AI API\n(bulbul:v4-flash)"]
    end

    Stores -- "HTTPS + X-Session-Id" --> API
    AI -- "httpx REST" --> Gemini
    TTS -- "httpx REST" --> Sarvam
```

### Tech Stack
- **Frontend:** React 18.3, TypeScript 5.8, Vite 6.2, Tailwind CSS 3.4, React Router 7.5, Zustand 5.0, Lucide React (hosted on **Netlify**)
- **Backend:** Python 3.12, FastAPI 0.115, Pydantic 2.11, Uvicorn, `httpx`, NumPy (hosted on **Render Docker**)
- **Document & OCR:** PyMuPDF (`fitz`) 1.25, Tesseract OCR 5.5.0 (`eng`, `tel`, `hin`, `guj`), Pillow 11.2
- **AI & Retrieval:** Google **Gemini `gemini-3.5-flash-lite`** + hybrid vector / pure-Python BM25 & TF-IDF retrieval with Unicode script tokenization
- **Voice:** **Sarvam AI `bulbul:v4-flash`** neural TTS + browser `SpeechRecognition` / fallback `SpeechSynthesis`

---

## Privacy & Security

- **API keys stay strictly server-side:** `GEMINI_API_KEY` and `SARVAM_API_KEY` never enter the frontend bundle or logs.
- **Session isolation:** Every document, analysis, chat, comparison, and TTS cache endpoint enforces `X-Session-Id` ownership and returns `404` on cross-session access. *(Note: this is logical session isolation for stateless demos, not user-account authentication.)*
- **Temporary memory only:** Uploaded documents stay in RAM for up to `120` minutes (or until server restart / clicking **Clear All My Session Data**).
- **Safe validation & logging:** Explicit upload consent, extension + magic-byte checks, `15 MB` / `40`-page limits, and zero document content written to logs.

---

## API Overview

Base URL: **`https://janasetu-ai-backend.onrender.com`** (Full interactive docs: [`/docs`](https://janasetu-ai-backend.onrender.com/docs))

| Area | Key Endpoints |
|------|---------------|
| **Health** | `GET /health` |
| **Documents** | `POST /api/v1/documents/upload`, `POST /upload-pages`, `POST /load-sample?variant=v1\|v2\|rental\|trilingual`, `GET /ocr-status`, `GET /`, `GET /{doc_id}`, `GET /{doc_id}/preview`, `POST /{doc_id}/search`, `POST /compare`, `DELETE /{doc_id}`, `DELETE /session/clear` |
| **Analysis** | `POST /api/v1/analysis/{doc_id}/analyze`, `GET /{doc_id}/calendar`, `POST /{doc_id}/eligibility-check`, `POST /translate`, `GET /{doc_id}/report` |
| **Ask AI (RAG)** | `POST /api/v1/chat/ask`, `GET /api/v1/chat/conversations` |
| **Voice (TTS)** | `GET /api/v1/voice/capabilities`, `GET /speakers`, `POST /synthesize`, `POST /preview`, `GET /{doc_id}/narration` |
| **Languages** | `GET /api/v1/languages`, `GET /glossary`, `POST /feedback`, `GET /feedback` |

---

## Verification & Quality Status

- **Backend Automated Suite (`pytest`):** **30 passed** — covers API validation, OCR, session ownership isolation, cross-lingual retrieval, Gujarati/Bhili registry, Gemini `429`/`500`/`503`/`504` failover/retries, and a regression test preventing retired `gemini-2.5-flash` references.
- **Frontend Production Build (`tsc && vite build`):** **Passed (0 errors)**.
- **Live Production Checks:** Verified live Render `tesseract 5.5.0` (`eng`, `tel`, `hin`, `guj`), all 3 Gujarati Sarvam `bulbul:v4-flash` previews (`200 OK`, `audio/mpeg`), rental/trilingual demo ingestion, and real Gemini `gemini-3.5-flash-lite` RAG Q&A with citations.
- **Detailed Reports:** [GEMINI_MODEL_MIGRATION_REPORT.md](docs/GEMINI_MODEL_MIGRATION_REPORT.md) · [POST_RELEASE_PRODUCTION_QA_REPORT.md](docs/POST_RELEASE_PRODUCTION_QA_REPORT.md) · [MULTILINGUAL_LANGUAGE_SUPPORT_REPORT.md](docs/MULTILINGUAL_LANGUAGE_SUPPORT_REPORT.md)

---

## Screenshots

| Landing Page (Desktop) | Dashboard (Light) |
|------------------------|-------------------|
| ![Landing Page](docs/qa-screenshots/landing-hero-redesign/landing-desktop-1440x900.png) | ![Dashboard Light](docs/qa-screenshots/phase-2/02-dashboard-desktop-light.png) |

| Voice AI Assistant (Light) | Voice AI Assistant (Dark) |
|----------------------------|---------------------------|
| ![Voice Assistant Light](docs/qa-screenshots/voice-assistant-stitch/voice-assistant-desktop-light.png) | ![Voice Assistant Dark](docs/qa-screenshots/voice-assistant-stitch/voice-assistant-desktop-dark.png) |

| Document Workspace | Ask AI with Citations |
|--------------------|-----------------------|
| ![Workspace](docs/qa-screenshots/phase-2/04-workspace-desktop-light.png) | ![Ask AI](docs/qa-screenshots/phase-2/05-ask-ai-desktop-light.png) |

| Eligibility Checker | Risk Analysis |
|---------------------|---------------|
| ![Eligibility](docs/qa-screenshots/phase-2/07-eligibility-desktop-light.png) | ![Risk Analysis](docs/qa-screenshots/phase-2/09-risk-analysis-desktop-light.png) |

| Action Planner | Document Comparison |
|----------------|---------------------|
| ![Action Planner](docs/qa-screenshots/phase-2/08-action-planner-desktop-light.png) | ![Document Comparison](docs/qa-screenshots/phase-2/10-document-comparison-desktop-light.png) |

| Mobile Landing (`390×844`) | Mobile Voice Assistant |
|----------------------------|------------------------|
| ![Mobile Landing](docs/qa-screenshots/landing-hero-redesign/landing-mobile-390x844.png) | ![Mobile Voice](docs/qa-screenshots/voice-assistant-stitch/voice-assistant-mobile.png) |

---

## Limitations & Roadmap

- **Current limitations:** Bhili, Gondi, and Lambadi are experimental text/glossary only (no native voice/OCR yet); ephemeral RAM storage resets on container restart; free-tier Render services sleep after inactivity; `X-Session-Id` is logical isolation rather than full user accounts.
- **Next steps:** Community-validated tribal voice/translation models, optional authenticated persistent storage, PWA offline caching for low-connectivity areas, and downloadable regional-language audio summaries.

---

<details>
<summary><b>Developer Setup (Optional — Run Your Own Copy)</b></summary>

```bash
git clone https://github.com/ravvahemanth/janasetu-ai.git
cd janasetu-ai
```

**Backend (`backend/`):**
- Copy `backend/.env.example` → `backend/.env` and set `GEMINI_API_KEY` (and optional `SARVAM_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `TESSERACT_CMD`).
- Install & run:
```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

**Frontend (`frontend/`):**
- Set `VITE_API_BASE_URL` in `frontend/.env.local` if pointing to a custom backend (or leave empty to proxy to the backend during Vite dev).
- Install & run:
```bash
cd frontend
npm install
npm run dev
```

**Tests:**
```bash
cd backend && python -m pytest -v
cd frontend && npm run build
```

**Deployment config:** Frontend deploys via [`netlify.toml`](netlify.toml) (`VITE_API_BASE_URL`); backend deploys via [`backend/Dockerfile`](backend/Dockerfile) with `GEMINI_API_KEY`, `GEMINI_MODEL`, `SARVAM_API_KEY`, and `CORS_ORIGINS`.

</details>

---

## Team & Project Info

- **Maintainer:** [`@ravvahemanth`](https://github.com/ravvahemanth)
- **Hackathon:** Edvinci AI Hackathon 2026 — PS-03 (AI for Local Communities)
- **Project Resources:** [Google Drive Folder](https://drive.google.com/drive/folders/1jsn9PaHgwMLRfEQylLr-beEOOQ_rehsc?usp=sharing)

> **Disclaimer:** Janasetu AI provides simplified informational explanations derived strictly from uploaded documents. It is not legal, financial, or medical advice and does not guarantee official eligibility or benefits.

---

<div align="center">

**Janasetu AI is more than a document reader. It is a bridge between essential information and the people who need it most.**

### *Every Document Understood. Every Voice Heard.*

</div>
