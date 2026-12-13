# Janasetu AI — Phase 2 Real Browser UI QA Report

**Date:** 2026-12-12  
**Frontend:** `https://janasetu-ai.netlify.app`  
**Backend:** `https://janasetu-ai-backend.onrender.com`  
**Browser:** Chromium (`chromium-1148`, headless) via `playwright-core` (isolated in `%TEMP%\janasetu-qa`)  
**App Code Modified:** None.

---

## 1. Executive Summary

- **Console Errors:** `0`
- **Unhandled JS Exceptions:** `0`
- **Failed Network Requests (`>= 400`):** `0`
- **Broken Images:** `0`
- **Screenshots Captured:** `24` (saved in `docs/qa-screenshots/phase-2/`)
- **Real Bugs Found:** **1 Medium responsive layout bug** (Landing Page navbar horizontal overflow at `768×1024` tablet width) + **1 Low UX duplication note** (Document Comparison shows two headers / upload buttons inside `ActiveDocBar`).
- **Dark Mode & Mobile Visuals:** Verified visually — crisp contrast on `Open Workspace`, `Analyze Document`, `Compare Documents` (disabled), sidebar, and cards; clean mobile dashboard layout (`390×844`) with bottom nav.

---

## 2. Issues Discovered

### Issue 1 — Landing Page Navbar Horizontal Overflow on Tablet (`768×1024`)
- **Severity:** Medium
- **Screen:** Landing Page (`/`)
- **Browser & Viewport:** Chromium, `768 × 1024`
- **Measured Overflow:** `scrollWidth: 838px` vs. `innerWidth: 768px` (`+70px`)
- **Visual Observation:** Brand subtitle wraps vertically into 3 lines, `How It Works` and `Open Dashboard` wrap into 2 lines, and the right-side **Upload Document** button is clipped (`Upload Do...`).
- **Steps to Reproduce:** Open `https://janasetu-ai.netlify.app/` at `768 × 1024`.
- **Screenshot:** `docs/qa-screenshots/phase-2/01-landing-tablet.png`
- **Recommended Fix:** In `frontend/src/components/layout/Navbar.tsx`, hide the middle text links below `lg:` (`1024px`) instead of `md:` (`768px`), and add `whitespace-nowrap shrink-0` on the brand label and CTA buttons.

### Issue 2 — Duplicate Header & Upload Button on Document Comparison
- **Severity:** Low (Polish)
- **Screen:** Document Comparison (`/document-comparison`)
- **Browser & Viewport:** Chromium, `1440 × 900` (Dark & Light)
- **Visual Observation:** `ActiveDocBar` renders `Document Comparison` + `Upload New` above `ComparePanel`'s own `Compare Two Official Documents` + `Upload New Files`.
- **Screenshot:** `docs/qa-screenshots/phase-2/10-document-comparison-desktop-dark.png`
- **Recommended Fix:** Omit the redundant inner `Upload New Files` button or render `ComparePanel` directly inside `AppShell` without `ActiveDocBar`'s duplicate header.

---

## 3. Interaction & Coverage Matrix

| Test | Status | Notes |
| --- | --- | --- |
| All 11 screens rendered (Desktop `1440×900`, Light) | `PASSED` | All 11 captured, `0` console/network/image errors. |
| Dark Mode visual checks (Dashboard, Ask AI, Action Planner, Risk Analysis, Comparison) | `PASSED` | Inspected `09-risk-analysis-desktop-dark.png` & `10-document-comparison-desktop-dark.png`: crisp readability and button contrast. |
| Tablet `768×1024` (Landing, Dashboard, Comparison) | `FAILED` | Landing page overflows `+70px` (Issue 1). Dashboard & Comparison passed with zero overflow. |
| Mobile `390×844` (Landing, Dashboard, Ask AI, Action Planner, Comparison) | `PASSED` | Zero horizontal overflow on all 5 mobile captures; visually inspected `02-dashboard-mobile.png`. |
| Synthetic sample seeding & cleanup in browser session | `PASSED` | `seedSample: OK`, `cleanup: OK` (zero user data touched). |
| Action Planner UI task creation click-through | `NOT TESTED` | On `/action-planner`, `ActiveDocBar` requires clicking `Analyze Document` first before mounting `<ActionPlanPanel />`, so the test script saw `BUTTON NOT FOUND`. |

---

## 4. Captured Screenshots (`docs/qa-screenshots/phase-2/`)

- **Desktop Light (`1440×900`):** `01-landing-desktop-light.png` through `11-settings-desktop-light.png`
- **Desktop Dark (`1440×900`):** `02-dashboard-desktop-dark.png`, `05-ask-ai-desktop-dark.png`, `08-action-planner-desktop-dark.png`, `09-risk-analysis-desktop-dark.png`, `10-document-comparison-desktop-dark.png`
- **Tablet (`768×1024`):** `01-landing-tablet.png`, `02-dashboard-tablet.png`, `10-document-comparison-tablet.png`
- **Mobile (`390×844`):** `01-landing-mobile.png`, `02-dashboard-mobile.png`, `05-ask-ai-mobile.png`, `08-action-planner-mobile.png`, `10-document-comparison-mobile.png`
- **Raw Diagnostics:** `diagnostics.json`
