# Risk Analysis — Google Stitch UI Integration Report

**Date:** 2026-12-12  
**Stitch Source:** `stitch_janasetu_ai_document_platform/risk_analysis/code.html`  
**Modified Component:** `frontend/src/components/analysis/RisksPanel.tsx`  
**Route:** `/risk-analysis` (via `RiskAnalysisPage.tsx` inside `ActiveDocBar` and `AppShell`), also reused inside `DocumentWorkspace.tsx`.

---

## 1. Summary of Changes

Upgraded `RisksPanel.tsx` to match the Google Stitch **Risk & Penalty Analysis** design while keeping all existing FastAPI backend contracts, AI extraction logic, `useActionPlanStore`, `useVoiceStore`, and Light/Dark/System theme tokens intact.

- **Stitch Header:** `Risk & Penalty Analysis` (`font-headline`), dynamic document subtitle (`currentDoc?.filename`), and right-side teal **Hear Warnings in {Language}** button calling `useVoiceStore.speakAnswer()`.
- **Legal / Financial / Medical Disclaimer Banner:** Uses theme-safe warning container tokens (`bg-light-warning-container`, `border-light-warning/40`, `text-light-on-warning-container`).
- **Dynamic 3-Column Risk Summary Cards:** `High Severity`, `Medium Severity`, and `Low / Obligations` counts computed directly from `analysis.risks` (zero hardcoded numbers). Clicking a summary card toggles that severity filter.
- **Functional Severity Filter Pills:** `All`, `High`, `Medium`, `Low` with real counts, `aria-pressed` state, active navy styling, and a quick `Show all (N)` reset.
- **Fact vs. AI Interpretation Cards:** Sorted by severity (`high` → `medium` → `low`). Each card separates:
  - **Document Fact:** Extracted `source_excerpt` in monospace (`font-mono`), document filename, clickable page reference jumping to `/workspace/:docId` with highlight target, or an explicit fallback notice when `source_excerpt` is empty.
  - **AI Interpretation:** `explanation` and `potential_consequence` inside a distinct inset callout.
- **Accessible Severity Labels:** Icons (`warning`, `schedule`, `assignment_turned_in`), severity labels (`High Risk`, `Medium Warning`, `Low / Obligation`), meaning subtitle, and category badge — never relying on color alone.
- **Working Card Actions:**
  - **Add to Action Plan** → `useActionPlanStore.addTask()` with `origin: 'ai_chat'`, `priority: risk.severity`, deduplicated by `(title, docId)`, showing confirmation link to `/action-planner`.
  - **Open Page X / Open Source Document** → navigates to `/workspace/${currentDoc.doc_id}` and highlights the excerpt.
  - **Ask AI** → links to `/ask-ai`.
  - **Listen** → speaks the individual risk via Sarvam AI TTS (`useVoiceStore.speakAnswer`).
- **Empty States:** Separate states for (a) no risks identified in the document and (b) no risks matching the selected severity filter.
- **Dark / Light / System Mode:** Uses existing semantic `bg-light-*` / `text-light-*` / `border-light-*` tokens mapped in `frontend/src/index.css` under `.dark`.

---

## 2. Verification Matrix

| Check | Status | Notes |
| --- | --- | --- |
| Exact Stitch layout conversion (`RisksPanel.tsx`) | `PASSED` | Header, 3-column summary, severity pills, risk cards, inset callouts, Material Symbols icons. |
| Zero hardcoded demo values | `PASSED` | All counts, filenames, excerpts, and page refs come from `analysis` / `currentDoc`. |
| TypeScript check (`tsc`) | `PASSED` | Fixed `currentDoc.id` → `currentDoc.doc_id` to match `DocumentDetail`. |
| Production build (`npm run build`) | `PASSED` | Verified below (0 errors). |
| Backend unit/integration tests (`pytest`) | `PASSED` | `14 passed, 5 warnings in 9.21s`. |
| Backend API contract preserved | `PASSED` | No backend files or schemas modified. |
| Light / Dark / System visual screenshot audit | `BLOCKED` | Chrome remote debugging (`DevToolsActivePort`) unavailable in this environment. Please verify manually at `http://localhost:5173/risk-analysis`. |
| Live interactive browser click-through (Add to Action Plan, TTS playback, Ask AI nav) | `NOT TESTED` | Pending manual browser check. |

---

## 3. Manual Verification Checklist

1. Open `http://localhost:5173/risk-analysis` with an analyzed document.
2. Confirm summary counts match `All / High / Medium / Low` filter counts.
3. Click each filter pill and summary card to verify filtering and `Show all`.
4. Confirm each card distinguishes **Document Fact** (quote + page link) from **AI Interpretation**.
5. Click **Add to Action Plan**, then open `/action-planner` to confirm the task persists and deduplicates.
6. Click **Hear Warnings** and **Listen** to verify Sarvam TTS output.
7. Toggle Light / Dark / System theme in Settings and check contrast and mobile layout.
