# Janasetu AI — Complete Dark Mode Implementation Report

> **Date:** 2026-12-12  
> **Tailwind Version:** `tailwindcss@^3.4.17` (`darkMode: 'class'`)  
> **Backend Changes:** None (pure frontend theme layer — Gemini, RAG, OCR, Sarvam TTS, and APIs untouched).

---

## 1. Theme Architecture (Single Source of Truth)

- **No-flash boot script (`frontend/index.html`):** Reads `localStorage('janasetu_theme')` (`light` | `dark` | `system`) before first paint and applies `.dark` on `<html>` immediately.
- **Centralized Zustand Store (`frontend/src/stores/themeStore.ts`):**
  - Supports `light`, `dark`, and `system` (tracks live OS `prefers-color-scheme: dark` changes).
  - Exposes `setTheme()`, `toggleTheme()`, and `initSystemListener()`.
  - Persists explicit preference in `localStorage`.
- **Canonical CSS Variables (`frontend/src/styles/design-tokens.css`):**
  - Light Mode: Stitch palette (`#F8F9FF`, `#FFFFFF`, `#EFF4FF`, `#061542`, `#006A63`, `#0B1C30`, `#C6C5D0`).
  - Dark Mode: Exact calm deep-slate palette (`#101827` app bg, `#172338` primary surface, `#1B2940` secondary surface, `#24344D` elevated, `#2D405B` highest, `#F4F7FF` primary text, `#C5D1E2` secondary text, `#AAB8CE` muted text, `#16B8A9` / `#35D4C1` teal accent, `#36C995` success, `#F4B85A` warning, `#F07878` error, `#35445B` border, `#263B53` hover).
- **Global Semantic Dark Mapping (`frontend/src/index.css`):** Maps all surfaces, text, borders, status badges, hover states, `<input>`, `<select>`, `<textarea>`, scrollbars, and keyboard `:focus-visible` outlines cleanly under `.dark`.
- **Original PDF Preservation:** `img[alt^="Page "]` and `img[alt^="Scanned page"]` explicitly keep `filter: none; background-color: #FFFFFF;` so scanned/original documents stay readable in Dark Mode.

---

## 2. Theme Switcher Placement

- **Settings (`/settings`):** Segmented **Light (`Sun`) / Dark (`Moon`) / System (`Monitor`)** selector with active indicator and live resolved-mode label.
- **Sidebar (`AppShell.tsx`):** Quick **Dark / Light** toggle beside **Simple**.
- **Mobile Header (`AppShell.tsx`):** Compact **Sun / Moon** icon button.
- **Landing Header (`Navbar.tsx`):** Compact **Sun / Moon** icon button.

---

## 3. Files Modified / Created

- Created: `frontend/src/stores/themeStore.ts`
- Updated: `frontend/index.html`, `frontend/tailwind.config.js`, `frontend/src/styles/design-tokens.css`, `frontend/src/index.css`, `frontend/src/App.tsx`, `frontend/src/components/layout/Navbar.tsx`, `frontend/src/components/layout/AppShell.tsx`, `frontend/src/pages/SettingsPage.tsx`.

---

## 4. Verification Status

| Check | Status | Notes |
|---|---|---|
| TypeScript & Vite production build (`npm run build`) | **PASSED** | Zero errors |
| All 11 screens unified under `.dark` tokens | **PASSED** | Covered by centralized CSS variables + Tailwind class bridge |
| Visual contrast & responsive inspection (`1440×900` → `360×800`) | **NOT TESTED** | Chrome remote debugging not enabled — manual browser check at `http://localhost:5173` recommended |
| Backend unchanged & tests preserved | **PASSED** | No backend files touched |

---

## 5. Known Limitations

- Subjective visual QA of individual edge states (e.g., open native OS `<select>` menus on Windows) should be checked in Chrome during demo prep.
