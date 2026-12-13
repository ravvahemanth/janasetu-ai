# Janasetu AI — Mobile Responsive QA Report

**Date:** 2026-12-13  
**Project:** `E:\projects\janasetu AI`  
**Browser:** Chromium (`chromium-1148`, headless) via `playwright-core`  
**Status:** **FIXED & VERIFIED (0 / 40 horizontal overflows)** — **not committed, pushed, or deployed**.

---

## 1. Before vs. After Overflow Measurements (40 Checks: 10 Routes × 4 Viewports)

Viewports tested: `360×800`, `390×844`, `768×1024`, `1440×900`.

| Route | Viewport | Before (`scrollWidth / innerWidth`) | After |
| --- | --- | --- | --- |
| Landing (`/`) | `360×800` | `367 / 360` (`+7px`) | **`360 / 360` (`0px`)** |
| Dashboard (`/dashboard`) | `360×800` | `385 / 360` (`+25px`) | **`360 / 360` (`0px`)** |
| Voice Assistant (`/voice-assistant`) | `360×800` | `385 / 360` (`+25px`) | **`360 / 360` (`0px`)** |
| Eligibility (`/eligibility`) | `360×800` | `385 / 360` (`+25px`) | **`360 / 360` (`0px`)** |
| Action Planner (`/action-planner`) | `360×800` | `385 / 360` (`+25px`) | **`360 / 360` (`0px`)** |
| Risk Analysis (`/risk-analysis`) | `360×800` | `385 / 360` (`+25px`) | **`360 / 360` (`0px`)** |
| Document Comparison (`/document-comparison`) | `360×800` | `385 / 360` (`+25px`) | **`360 / 360` (`0px`)** |
| Landing (`/`) | `768×1024` | `838 / 768` (`+70px`, Phase 2 QA) | **`768 / 768` (`0px`)** |
| **All other 32 checks** | All | `0px` | **`0px`** |

- **Total Overflows:** `7` → **`0`** across all `40` checks!

---

## 2. Root Causes & Files Modified

1. **[Navbar.tsx](file:///e:/projects/janasetu%20AI/frontend/src/components/layout/Navbar.tsx):**
   - Desktop links appeared at `md:` (`768px`) instead of `lg:` (`1024px`), overflowing tablet viewports.
   - Brand logo and CTA buttons lacked `whitespace-nowrap shrink-0`.
   - Compact `Upload` label on `< 640px` phones eliminated the `+7px` overflow at `360×800`.
2. **[LanguageSelector.tsx](file:///e:/projects/janasetu%20AI/frontend/src/components/common/LanguageSelector.tsx):**
   - Native `<select>` expanded to fit long native language labels (e.g. `Bhili (भीली / ભીલી (Bhili))`), causing the identical `+25px` overflow across 6 routes at `360×800`.
   - Added `w-full sm:w-auto max-w-full min-w-0` to both wrapper and `<select>` elements (language + dialect).
3. **[ActiveDocBar.tsx](file:///e:/projects/janasetu%20AI/frontend/src/components/common/ActiveDocBar.tsx):**
   - Replaced `min-w-[180px]` on document `<select>` with `w-full min-w-0 max-w-full sm:max-w-md`.

---

## 3. Build, Tests & Screenshots

- **Frontend `tsc && vite build`:** **PASSED** (`0` errors; `dist/assets/index-CGc_2rpg.js`, `120.47 kB` gzip).
- **Playwright 40-check overflow audit:** **PASSED** (`overflowCount: 0` / `40` checks).
- **Screenshots saved:** `docs/qa-screenshots/mobile-responsive/` (`landing-360x800.png`, `dashboard-360x800.png`, `voice-assistant-360x800.png`, `risk-analysis-360x800.png`, `landing-768x1024.png`).
- **Git status:** Not committed, pushed, or deployed.
