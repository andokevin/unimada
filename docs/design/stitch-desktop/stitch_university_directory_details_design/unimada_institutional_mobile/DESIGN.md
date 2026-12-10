---
name: UniMada Institutional Mobile
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#45464e'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#75777f'
  outline-variant: '#c5c6cf'
  surface-tint: '#4f5e83'
  primary: '#000922'
  on-primary: '#ffffff'
  primary-container: '#0f2042'
  on-primary-container: '#7988b0'
  inverse-primary: '#b6c6f1'
  secondary: '#0051d5'
  on-secondary: '#ffffff'
  secondary-container: '#316bf3'
  on-secondary-container: '#fefcff'
  tertiary: '#000d06'
  on-tertiary: '#ffffff'
  tertiary-container: '#002718'
  on-tertiary-container: '#159b6e'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d9e2ff'
  primary-fixed-dim: '#b6c6f1'
  on-primary-fixed: '#081a3c'
  on-primary-fixed-variant: '#37466a'
  secondary-fixed: '#dbe1ff'
  secondary-fixed-dim: '#b4c5ff'
  on-secondary-fixed: '#00174b'
  on-secondary-fixed-variant: '#003ea8'
  tertiary-fixed: '#85f8c4'
  tertiary-fixed-dim: '#68dba9'
  on-tertiary-fixed: '#002114'
  on-tertiary-fixed-variant: '#005137'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 26px
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 22px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 0.75rem
  gutter-tablet: 1rem
  margin: 1rem
  margin-tablet: 1.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
---

## Brand & Style

The design system establishes a trustworthy, modern, and accessible public utility presence for Malagasy higher education and national entrance examinations. Its aesthetic balances civic authority with mobile-first clarity, serving students, parents, and administrative staff across varied mobile connections and devices.

The design movement adopts a **Clean Corporate Modernism** tailored for public service: crisp, structured card containers, ultra-legible typography, deliberate touch affordances, and zero visual clutter. It prioritizes rapid comprehension, confidence in administrative transactions (e.g., identity verification and Mobile Money fees), and high contrast under daylight conditions.

## Colors

The color palette reflects institutional stability and digital convenience:

- **Primary (`#0F2042` / Deep Marine):** Anchor color for headers, institutional hero surfaces, primary navigation tabs, and high-emphasis credentials.
- **Secondary (`#2563EB` / Royal Blue):** The primary interaction driver for mobile CTAs, links, active tab underlines, and selection states.
- **Tertiary (`#059669` / Emerald Green):** Verification badges, payment confirmations (MVola, Orange Money, Airtel Money), and validated document indicators.
- **Accent Warning (`#D97706` / Amber Gold):** Status flags, contest deadlines, urgent notices ("IMPORTANT"), and intake timelines.
- **Neutrals & Surfaces:** Pure white (`#FFFFFF`) cards layered over soft ambient backgrounds (`#F8FAFC` and `#F1F5F9`) with structural hairline dividers in `#E2E8F0`.

## Typography

The type scale pairs **Plus Jakarta Sans** for headlines and interactive indicators with **Inter** for dense transactional reading and metadata.

All mobile body levels maintain generous line heights for instant readability on budget screens. Document verification numbers and reference codes utilize `body-md` set to tabular numerals. Header tracking remains slightly tightened to anchor dense university titles without breaking layout boundaries.

## Layout & Spacing

A compact, fluid layout model designed specifically for mobile ergonomics:

- **Mobile Canvas:** 16px (`1rem`) outer lateral margins preserve edge safety on narrow screens, scaling to 24px (`1.5rem`) on tablets.
- **Rhythm:** Form fields, institutional directory items, and contest cards obey an 8px vertical baseline rhythm.
- **Interactive Targets:** Every clickable item (actions, filter tags, university listings) maintains a minimum height of 44px to satisfy mobile accessibility standards.

## Elevation & Depth

Visual hierarchy relies on crisp surface layering rather than dramatic, battery-draining shadows:

- **Level 0 (Canvas Base):** Tinted soft grey `#F8FAFC`.
- **Level 1 (Default Cards & Shelves):** Solid `#FFFFFF` enclosed by a 1px border of `#E2E8F0` with a subtle ambient falloff (`0 1px 3px rgba(15, 32, 66, 0.05)`).
- **Level 2 (Sticky Headers & Floating Action Bar):** Solid `#FFFFFF` or `#0F2042` with `0 4px 12px rgba(15, 32, 66, 0.08)`.
- **Level 3 (Modal Bottom Sheets):** Elevated sheet with `#000000` backdrop overlay at 40% opacity and upward diffuse shadow `0 -4px 20px rgba(0, 0, 0, 0.12)`.

## Shapes

The design system employs **Rounded (`2`)** geometry to keep interfaces disciplined and approachable:

- Default buttons, inputs, and small badges apply 8px (`0.5rem`).
- Information cards, university badges, and hero containers feature 16px (`1rem`).
- Status pills, verification flags, and Mobile Money service badges adopt full pill radii (`9999px`) to distinguish categorical tags from interactive surfaces.

## Components

### Buttons
- **Primary:** Background `#2563EB`, text `#FFFFFF`, 48px height, 8px radius, centered font `label-md`. Active feedback state lowers opacity to 90% or deepens to `#1D4ED8`.
- **Secondary / Institutional:** Background `#0F2042`, text `#FFFFFF` for overarching institutional operations (e.g., "Accéder à mon espace").
- **Outline / Document:** Border 1.5px solid `#CBD5E1`, background transparent, text `#0F2042`, paired with an action icon (e.g., "Vérifier un document").

### Badges & Chips
- **Announcement / Important:** Amber background (`#FEF3C7`), text `#B45309`, uppercase `label-sm`, pill-shaped with 4px vertical padding and 8px horizontal padding.
- **Mobile Money / Status:** Emerald background (`#ECFDF5`), text `#047857`, preceded by a 6px status dot or payment gateway logo.

### University Cards & Directory Items
- Encased in Level 1 card styling. Left-aligned square university monogram block (44x44px, background `#0F2042`, text `#FFFFFF`, rounded 8px), followed by university title and open concours count, terminated on the right by a subtle chevron `#94A3B8`.

### Input Fields
- Enclosed 48px tall boxes with `#FFFFFF` background, 1px border `#CBD5E1`, and `#64748B` placeholder. Active focus shifts border to 2px `#2563EB` without layout shift.