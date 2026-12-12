# Janasetu AI — Ask AI Stitch Implementation Report

> **Date:** 2026-12-12  
> **Reference Design:** `stitch_janasetu_ai_document_platform/ask_ai/code.html`  
> **Route:** `/ask-ai` (inside persistent `AppShell` with `Ask AI` highlighted in `#061542` navy)

---

## 1. Files Created & Modified

### New Modular Components
- `frontend/src/components/chat/AskAIHeader.tsx` — Page title (`Ask AI About This Document`), subtitle, segmented **Answer Language Switcher** (`English`, `తెలుగు`, `हिन्दी`), and teal **Check My Eligibility** link (`/eligibility`).
- `frontend/src/components/chat/DocumentGroundingStrip.tsx` — Horizontal grounding bar showing real active document name, short doc ID, indexed page count, optional multi-doc switcher, and **View Original PDF →** link (`/workspace/:docId`). Zero hardcoded sample titles.
- `frontend/src/components/chat/SuggestedQuestions.tsx` — Exact 3 Stitch pill buttons (*What documents do I need?*, *What happens if I miss the deadline?*, *Does this cover bus pass fees?*). Clicking dispatches straight to the live RAG API (zero hardcoded preset answers).
- `frontend/src/components/chat/ChatConversation.tsx` — Right-aligned navy user bubbles, left-aligned white **Verified Answer** cards with clickable `Source: Page X` monospace badge, **Original Document Evidence** quote box (only real backend citations), **Read aloud in Telugu/Hindi** (Sarvam Bulbul V4 Flash), **Add to Action Plan** link, and Stitch amber **Not Mentioned in This Document** warning panel (`found_in_document === false`).
- `frontend/src/components/chat/AskQuestionInput.tsx` — Anchored bottom input bar (`Type a question or tap Speak...`), Enter submission, empty-input rejection, **Speak** mic button (real `SpeechRecognition` with graceful fallback), and teal **Ask** button.

### Updated
- `frontend/src/pages/AskAIPage.tsx` — Composes the exact Stitch layout using the 5 modular components above, wired to `useDocumentStore` and `useConversationStore`.

### Reused Existing Services & Stores
- `useDocumentStore` (active document, citation highlight jump, language/dialect)
- `useConversationStore` (real `POST /api/v1/chat/ask`, conversation history, error handling)
- `useVoiceStore` (Sarvam Bulbul V4 Flash `speakAnswer`, `stopAll`, browser `startListening` / `stopListening`)
- `AppShell` (`260px` desktop sidebar, mobile drawer, 4-tab mobile bottom nav)

---

## 2. Backend API Integration

- `POST /api/v1/chat/ask` — Real Gemini + RAG retrieval, multi-language answers (`en`, `te`, `hi`), `found_in_document`, and `citations` (`page_number`, `paragraph_index`, `excerpt`).
- `POST /api/v1/voice/synthesize` (via `useVoiceStore.speakAnswer`) — Sarvam Bulbul V4 Flash TTS with Telugu Unicode guard & SHA-256 cache.
- Zero backend changes required; zero API keys exposed in frontend code.

---

## 3. Design Tokens & Tailwind Status

- **Tailwind version:** `tailwindcss@^3.4.17` (Tailwind v3, PostCSS).
- All Stitch `light-*` classes (`bg-light-surface`, `text-light-on-surface`, `bg-light-primary`, `bg-light-secondary`, `border-light-outline-variant`, `bg-light-surface-container-low`, `bg-light-surface-container-lowest`, `bg-light-warning-container`, `border-light-warning`) are configured in `frontend/tailwind.config.js` and `frontend/src/styles/design-tokens.css`.
- Fonts active: **Alata** (headings), **Instrument Sans** (body), **Source Code Pro** (evidence & citations), **Material Symbols Outlined** (icons).

---

## 4. Verification Status

| Check | Status | Notes |
|---|---|---|
| TypeScript & Vite production build (`npm run build`) | **PASSED** | Zero errors (exact bundle size reported in response) |
| Live backend `POST /api/v1/chat/ask` & citations | **PASSED** | Verified in earlier live integration tests (grounded + missing-info honesty + Telugu) |
| Live Sarvam Bulbul V4 Flash TTS (`te-IN`, `hi-IN`, `en-IN`) | **PASSED** | Verified via backend synthesis tests |
| Visual side-by-side browser comparison (`1440×900`, `390×844`, etc.) | **BLOCKED** | Chrome remote debugging not enabled — manual check at `http://localhost:5173/ask-ai` needed |
| Live microphone permission & subjective audio playback | **NOT TESTED** | Requires manual browser check |

---

## 5. Remaining Limitations

- Clicking **Add to Action Plan** navigates to `/action-planner` (it does not append custom chat messages as new checklist rows, because the backend has no custom checklist-item mutation endpoint).
- Native speech recognition uses the browser's `SpeechRecognition` API (Chrome/Edge) with a clear fallback banner if unavailable.
