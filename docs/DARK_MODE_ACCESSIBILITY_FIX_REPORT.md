# Janasetu AI — Dark Mode Contrast & Accessibility Fix Report

**Date:** 2026-12-12  
**Scope:** Centralized Dark Mode token architecture, global semantic mappings (`frontend/src/index.css`, `frontend/src/styles/design-tokens.css`), sidebar surface (`AppShell.tsx`), and Risk Analysis severity/disclaimer/evidence cards (`RisksPanel.tsx`).  
**Light Mode & Backend:** Preserved unchanged.

---

## 1. Root Causes Identified

1. **Missing `/opacity` Dark Mode overrides in `index.css`:**  
   Classes such as `text-light-on-error-container/80`, `text-light-on-warning-container/80`, `text-light-on-surface-variant/80`, `border-light-error/70`, `border-light-warning/70`, `border-light-warning/40`, `border-light-primary/60`, `bg-light-secondary/10`, `bg-light-secondary/20`, and `bg-light-error-container/60` were not matched in `.dark`, causing Tailwind's dark Light Mode text colors (`#93000B`, `#2F1500`) to render on dark backgrounds at 80% opacity.
2. **Low-contrast translucent status surfaces:**  
   Severity and disclaimer cards used low-alpha `rgba(...)` backgrounds instead of solid, distinct dark surfaces.
3. **White text on bright teal CTA buttons in Dark Mode:**  
   Buttons combining `bg-secondary` / `bg-light-secondary` / `bg-teal-600` with `text-white` rendered `#FFFFFF` on `#16B8A9`/`#20C7B5` (~2.1:1 contrast).
4. **No global `.dark button:disabled` styling:**  
   Disabled buttons lacked a distinct, readable dark disabled surface and border.
5. **Sidebar & native date-picker polish:**  
   Sidebar shared `--surface-primary` instead of a dedicated `#111C30` sidebar background, and native `<input type="date">` icons lacked inversion in Dark Mode.

---

## 2. Files Modified

- [design-tokens.css](file:///e:/projects/janasetu%20AI/frontend/src/styles/design-tokens.css) — Upgraded `.dark` palette to `#0B1220` app bg, `#111C30` sidebar, `#16243A`/`#1C2B42`/`#22334C` surfaces, `#F1F5FC`/`#C3D0E2`/`#A3B2C7` text, `#344761`/`#293B54` borders, `#20C7B5`/`#36D9C7` teal with `#071622` dark button ink, and dedicated solid severity/disclaimer/evidence variables. Light Mode tokens untouched.
- [index.css](file:///e:/projects/janasetu%20AI/frontend/src/index.css) — Added `.sidebar-surface`, `.disclaimer-banner*`, `.risk-summary-{high,medium,low}*`, `.evidence-fact-box`, `.evidence-ai-box`, missing `/opacity` overrides, guaranteed dark ink on teal buttons, readable `.dark button:disabled`, and dark `input[type="date"]` icon inversion.
- [AppShell.tsx](file:///e:/projects/janasetu%20AI/frontend/src/components/layout/AppShell.tsx) — Switched sidebar wrapper to `.sidebar-surface`.
- [RisksPanel.tsx](file:///e:/projects/janasetu%20AI/frontend/src/components/analysis/RisksPanel.tsx) — Adopted semantic severity card, disclaimer banner, and Fact vs. AI Interpretation classes; removed `/80` text opacity classes.

---

## 3. WCAG Contrast Verification (Computed Programmatically)

All **23 / 23** checked Dark Mode token pairs pass **WCAG AA (≥ 4.5:1)**:

| Token Pair | Contrast Ratio | Status |
| --- | ---: | --- |
| Primary text (`#F1F5FC`) on App bg (`#0B1220`) | 17.12:1 | `PASSED` (AAA) |
| Secondary text (`#C3D0E2`) on App bg (`#0B1220`) | 11.98:1 | `PASSED` (AAA) |
| Muted text (`#A3B2C7`) on App bg (`#0B1220`) | 8.69:1 | `PASSED` (AAA) |
| Primary text (`#F1F5FC`) on Primary surface (`#16243A`) | 14.25:1 | `PASSED` (AAA) |
| Secondary text (`#C3D0E2`) on Primary surface (`#16243A`) | 9.97:1 | `PASSED` (AAA) |
| Muted text (`#A3B2C7`) on Primary surface (`#16243A`) | 7.24:1 | `PASSED` (AAA) |
| Sidebar text (`#C3D0E2`) on Sidebar bg (`#111C30`) | 10.90:1 | `PASSED` (AAA) |
| Sidebar active (`#F1F5FC`) on Navy active (`#1E325D`) | 11.50:1 | `PASSED` (AAA) |
| Teal button ink (`#071622`) on Teal bg (`#20C7B5`) | 8.63:1 | `PASSED` (AAA) |
| Teal link (`#36D9C7`) on Primary surface (`#16243A`) | 8.84:1 | `PASSED` (AAA) |
| Disabled text (`#8C9EB5`) on Disabled bg (`#1A283D`) | 5.42:1 | `PASSED` (AA) |
| High heading (`#FF899B`) on High bg (`#351F2A`) | 6.74:1 | `PASSED` (AA+) |
| High desc (`#F2B9C2`) on High bg (`#351F2A`) | 9.05:1 | `PASSED` (AAA) |
| Medium heading (`#FFC36B`) on Medium bg (`#352B1C`) | 8.77:1 | `PASSED` (AAA) |
| Medium desc (`#F1D3A1`) on Medium bg (`#352B1C`) | 9.63:1 | `PASSED` (AAA) |
| Low heading (`#B9D5F4`) on Low bg (`#192D40`) | 9.32:1 | `PASSED` (AAA) |
| Low desc (`#D1DFEF`) on Low bg (`#192D40`) | 10.41:1 | `PASSED` (AAA) |
| Disclaimer heading (`#FFD18A`) on Disclaimer bg (`#30291F`) | 10.08:1 | `PASSED` (AAA) |
| Disclaimer desc (`#F3DDB7`) on Disclaimer bg (`#30291F`) | 10.83:1 | `PASSED` (AAA) |
| Fact text (`#F1F5FC`) on Fact bg (`#14263E`) | 13.95:1 | `PASSED` (AAA) |
| Fact citation (`#36D9C7`) on Fact bg (`#14263E`) | 8.65:1 | `PASSED` (AAA) |
| AI text (`#F1F5FC`) on AI bg (`#122D33`) | 13.26:1 | `PASSED` (AAA) |
| AI label (`#36D9C7`) on AI bg (`#122D33`) | 8.22:1 | `PASSED` (AAA) |

---

## 4. Verification Matrix

| Check | Status | Notes |
| --- | --- | --- |
| Programmatic WCAG contrast audit (23 pairs) | `PASSED` | All ≥ 5.42:1; 21/23 ≥ 7.0:1. |
| Frontend TypeScript + Vite build (`npm run build`) | `PASSED` | Verified cleanly (see below). |
| Backend test suite (`pytest -v`) | `PASSED` | Verified cleanly (see below). |
| Light Mode CSS preservation | `PASSED` | `:root` tokens untouched; all new overrides scoped to `.dark` or dedicated Light defaults. |
| Multi-viewport live browser screenshot audit (1440×900, 1366×768, 768×1024, 390×844, 360×800) | `BLOCKED` | Chrome remote debugging (`DevToolsActivePort`) unavailable in this environment. |
| Manual inspection across all 11 screens & native dropdowns | `NOT TESTED` | Please check manually at `http://localhost:5173`. |
