---
name: "Janasetu AI Design System"
description: "A trustworthy, high-contrast, voice-first civic AI design system built for clarity, multilingual accessibility, and low-friction document understanding."
---

## Overview

Janasetu AI bridges complex government, legal, and financial paperwork with everyday understanding for rural and tribal communities. The visual language combines the crisp structural clarity of modern SaaS tools like Linear and Notion with the dependable, high-trust restraint of digital public infrastructure.

The interface prioritizes legibility, generous touch targets, clear icon-plus-label pairing, and calm off-white surfaces. It avoids decorative gradients, glassmorphism, and dense visual noise so users with varying technical literacy can focus on one clear action at a time.

## Colors

The palette pairs a deep authoritative navy primary for structural trust and navigation with an accessible teal secondary for positive actions, uploads, and voice controls. Soft off-white surfaces and subtle cool-gray borders separate content cleanly without heavy shadows. Semantic status colors for success, warning, and error are reserved strictly for eligibility, risk, and verification states.

```yaml
colors:
  light:
    primary: "#061542"
    on-primary: "#FFFFFF"
    primary-container: "#1E2B58"
    on-primary-container: "#8793C7"
    secondary: "#006A63"
    on-secondary: "#FFFFFF"
    secondary-container: "#99EFE5"
    on-secondary-container: "#006F67"
    tertiary: "#0E0062"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#1D009D"
    on-tertiary-container: "#8C87FF"
    error: "#BF0715"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000B"
    warning: "#904D00"
    on-warning: "#FFFFFF"
    warning-container: "#FFDCC3"
    on-warning-container: "#2F1500"
    success: "#006A63"
    on-success: "#FFFFFF"
    success-container: "#72F7EA"
    on-success-container: "#00201D"
    background: "#F8F9FF"
    on-background: "#0B1C30"
    surface: "#F8F9FF"
    surface-dim: "#CBDBF5"
    surface-bright: "#F8F9FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EFF4FF"
    surface-container: "#E5EEFF"
    surface-container-high: "#DCE9FF"
    surface-container-highest: "#D3E4FE"
    on-surface: "#0B1C30"
    surface-variant: "#E2E1EC"
    on-surface-variant: "#45464F"
    outline: "#767680"
    outline-variant: "#C6C5D0"
    inverse-surface: "#213145"
    inverse-on-surface: "#EAF1FF"
    inverse-primary: "#B8C4FB"
```

## Typography

Typography balances approachable authority with exceptional screen legibility across English and Indic script contexts. **Alata** anchors display and section headings with clean geometric poise. **Instrument Sans** serves all body copy, action labels, and explanations with open counters and high readability. **Source Code Pro** formats document reference numbers, dates, and monetary figures with `tabular-nums` alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Alata"
    fontSize: 44px
    fontWeight: 400
    lineHeight: 52px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Alata"
    fontSize: 30px
    fontWeight: 400
    lineHeight: 38px
    letterSpacing: -0.25px
  display-md:
    fontFamily: "Alata"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 44px
    letterSpacing: -0.25px
  display-md-mobile:
    fontFamily: "Alata"
    fontSize: 26px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: 0px
  headline-lg:
    fontFamily: "Alata"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Alata"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.25px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a responsive shell that adapts from a single-column mobile layout with bottom/drawer navigation at `390px` to a persistent `260px` sidebar and fluid `12-column` content workspace on desktop (`1280px+`, max-width `1360px`). Every spacing value derives from a strict `4px` / `8px` grid so touch targets stay at least `44px` tall on mobile and desktop.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on tonal surface stepping (`surface` to `surface-container-lowest` white cards and `surface-container-low` inset panels) paired with crisp `1px` `outline-variant` borders. Drop shadows are minimal and reserved strictly for floating menus, modals, and mobile drawers. Glassmorphism and backdrop blurs are prohibited.

## Shapes

Corners are approachable and structured without feeling toy-like. Buttons and form inputs use `8px` (`DEFAULT`) or `12px` (`md`), cards and document panels use `12px` (`md`) or `16px` (`lg`), and status pills or voice controls use `full` (`9999px`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, predictable, and respectful of `prefers-reduced-motion`. Button presses and hover states respond within `120ms`, while drawers, modals, and audio waveform transitions settle smoothly within `220ms`. Nothing animates purely for decoration.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is warm, plain-spoken, and free of bureaucratic jargon. Write in short sentences at a 6th-grade reading level so rural users and first-time smartphone users immediately understand what a document means and what to do next.

- **Capitalisation:** Sentence case for all headings, navigation items, and button labels.
- **Action Labels:** Use clear verb-object labels paired with icons (`Upload Document`, `Listen in Telugu`, `Check Eligibility`, `Ask About This Page`).
- **States:** Empty states explain what to do next with a single primary button; loading states name the exact step (`Reading page 2 of 4...`); error states explain what went wrong in plain words and offer a direct retry or photo retake.
- **Numbers & Dates:** Format dates as `15 Jan 2026` and currency as `₹12,500` using `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
