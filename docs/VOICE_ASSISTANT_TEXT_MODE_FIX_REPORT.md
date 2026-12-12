# Janasetu AI — Voice Assistant Text Mode Bug Fix & UI Redesign Report

> **Date:** 2026-12-12  
> **Scope:** Genuine `voice` / `text` mode separation, safe playback pause on mode switch, polished Stitch-aligned Text Reading Assistant, mobile collapsible document viewer.

---

## 1. Root Cause of the Text Mode Bug

In `frontend/src/components/voice/VoiceAssistantPanel.tsx`, the `Voice Mode` / `Text Mode` toggle updated `interactionMode` in `useVoiceStore`, **but only changed the button highlight class**. The panel never switched UI trees, never hid voice controls (`Explain Aloud`, `Ask by Voice`, `Pause`, `Stop`, `Speed`, `Voice`, `Preview Voice`), and never paused active audio/microphone when entering Text Mode.

---

## 2. Changes Made

### State Management — `frontend/src/stores/voiceStore.ts`
- Updated `setInteractionMode('text')` to safely stop any active microphone stream, pause active Sarvam/browser narration while preserving `savedResumeIndex`, and clear `interimTranscript` so audio never keeps playing unexpectedly in Text Mode.
- Switching modes triggers **zero** API requests and preserves the active document, analysis, narration segments, and conversation history.

### New Component — `frontend/src/components/voice/TextReadingPanel.tsx`
- Crisp white Stitch reading interface (`#FFFFFF`, `#061542`, `#006A63`, `#EFF4FF`, `#C6C5D0`, `Alata` / `Instrument Sans` / `Source Code Pro`).
- **Header:** `Text Reading Assistant`, `Text Mode Active` badge, clear `Voice Mode` / `Text Mode` toggle.
- **Reading controls:** `A- / A / A+` text size controls, **Copy Explanation** button (real clipboard API), **Expand All / Collapse All**.
- **Real backend content:** Displays actual `title`, `one_line_summary`, `simple_summary`, `important_dates`, `important_amounts`, and `sections` with clickable `Page X` citations jumping to `DocumentViewer`.
- **Section navigation:** Real `Section X of Y · % viewed` progress bar + `Previous` / `Next` buttons + active section highlight.
- **Typed Q&A (no mic button):** Suggested question pills, full-width text input + `Ask` button (Enter submits, loading disables duplicate submit), verified AI answer cards with citations, and amber **Not Mentioned in This Document** panel.

### Updated Components
- `frontend/src/components/voice/VoiceAssistantPanel.tsx` — Renders `<TextReadingPanel />` when `interactionMode === 'text'`; switched Voice Mode card from decorative gradient to crisp flat Stitch `#061542` primary navy. All Sarvam Bulbul V4 Flash controls, caching, Telugu Unicode guard, and interrupt/resume logic remain intact.
- `frontend/src/pages/VoiceAssistantPage.tsx` — Responsive `lg:grid-cols-12` split (`7/5` ≈ `58%/42%`) with a mobile collapsible **Show Original Document / Hide Document Viewer** toggle so small screens stay single-column.

---

## 3. Verification Status

| Check | Status | Notes |
|---|---|---|
| Frontend TypeScript + Vite production build (`npm run build`) | **PASSED** | Zero errors |
| Backend pytest (`python -m pytest -v`) | **PASSED** | 14 / 14 passed |
| Visual / interactive browser testing (`1440×900` → `360×800`) | **NOT TESTED** | Chrome remote debugging not enabled — manual check at `http://localhost:5173/voice-assistant` needed |

---

## 4. Simple Mode vs. Text Mode

- **Text Mode** = Assistant interaction & presentation mode (reading UI, typed Q&A, no voice controls).
- **Simple Mode** = Independent accessibility setting in the sidebar/Settings (larger global text, `>= 44px` touch targets, simplified layout).

## 5. Remaining Limitations

- Copy Explanation depends on browser clipboard permissions (`navigator.clipboard.writeText`).
- Live audio playback and visual responsive checks across all 5 viewports require manual verification in Chrome.
