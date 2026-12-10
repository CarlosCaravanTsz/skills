---
version: alpha
name: SaaS Premium
description: Calm, dense, neutral-first product UI. Ink on near-white, one restrained accent, hairline borders, 8px radius, quick quiet motion.
colors:
  primary: "#171717"
  on-primary: "#FAFAFA"
  accent: "#5266EB"
  on-accent: "#FFFFFF"
  error: "#D92D20"
  success: "#12805C"
  warning: "#B54708"
  background: "#FAFAFB"
  surface: "#FFFFFF"
  surface-muted: "#F3F4F6"
  on-surface: "#1C1D1F"
  on-surface-muted: "#646A75"
  border: "#E6E7EA"
  border-strong: "#E4E7EC"
  dark-background: "#08090A"
  dark-surface: "#101112"
  dark-surface-muted: "#161718"
  dark-on-surface: "#F7F8F8"
  dark-on-surface-muted: "#8A8F98"
  dark-border: "#232427"
  dark-border-strong: "#2E2E32"
  dark-accent: "#8796F7"
  dark-error: "#F97066"
  dark-success: "#3CCB7F"
  dark-warning: "#F5B544"
typography:
  headline-display:
    fontFamily: Inter
    fontSize: 56px
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: -0.01em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.43
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.33
  mono-sm:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.66
rounded:
  none: 0px
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 1, 1)
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    height: 32px
    padding: 12px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    height: 32px
    padding: 12px
  input-default:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    height: 32px
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: 16px
  badge:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.sm}"
  table-header:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.label-sm}"
    height: 36px
  table-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-sm}"
    height: 40px
---

# SaaS Premium

## Overview

Product UI for work tools used all day. Calm, dense and precise: the data is the visual interest, not decoration. Neutral ink on near-white (light) or near-black (dark), one restrained accent, hairline borders instead of heavy shadows. Feels fast because it is quiet.

## Colors

- Neutrals carry 95% of every screen. `primary` is ink (#171717), so the main button is black on light and inverts on dark.
- `accent` (#5266EB) marks one thing per view: focus rings, the selected nav item, links, one chart series. Never a fill for large areas.
- Status colors (`error`, `success`, `warning`) appear only on status: badges, deltas, alerts. Dark mode uses the lighter `dark-accent`, `dark-error`, `dark-success`, `dark-warning` so colored text keeps 4.5:1.
- Muted text is `on-surface-muted`; it passes 4.5:1 on its surfaces. Never go lighter than that for text.
- Dark mode uses the `dark-*` tokens, not an inverted light palette. Borders become low-alpha white.

## Typography

- One family: Inter (variable). Mono only for code, ids and numbers in tables: JetBrains Mono.
- App screens stay at 12–24px. `headline-display` is for marketing pages only.
- Weights: 400 body, 500 labels and buttons, 600 headings. No 700+ in app UI.
- Numbers in tables, KPIs and deltas use `tabular-nums`.
- Headings use `text-balance`; paragraphs `text-pretty`.

## Layout

- 4px base unit. Controls 32px tall (28px compact, 36px touch-first forms).
- App shell: 240–264px sidebar, 48–56px top bar, content max width 1280–1440px, 24px page padding (16px on mobile).
- Group with spacing first, borders second, cards last. Never nest cards.
- Tabular data always renders through the library's data grid, never raw table markup. Header 36px, rows 40px (`table-header`, `table-row`); sticky header; toolbar (filters, count) sits directly above.

## Elevation & Depth

Flat by default. Separation comes from 1px `border` lines and surface steps (`background` → `surface` → `surface-muted`). Shadows only on floating layers (menus, popovers, dialogs, toasts): a soft offset shadow plus a 1px ring, e.g. `0 0 0 1px rgb(11 13 24 / 0.06), 0 1px 2px rgb(11 13 24 / 0.04), 0 8px 24px rgb(11 13 24 / 0.08)`. No colored glows.

## Shapes

- `md` 8px for buttons, inputs and menu items; `lg` 12px for cards and dialogs; `sm` 6px for badges and small chips; `full` only for avatars, toggles and pills.
- One radius family per view. Inner radius = outer radius minus padding.

## Motion & Micro-interaction

- Hover and press: `state-change` (150ms). Menus, popovers, dialogs entering: `surface-enter` (200ms, ease-out). Leaving: `surface-exit` (150ms).
- App UI stays within 150–250ms. Animate `transform` and `opacity` only.
- No entrance animations on page load, no looping motion, honor `prefers-reduced-motion`.

## Voice & Content Strategy

- **Tone:** precise, calm, plain. No exclamation marks or hype.
- **Capitalization:** sentence case for headings, buttons, labels and menus.
- **Actions:** verb + object ("Create invoice", "Invite member"), never "Submit" or "OK".
- **Empty states:** say what belongs here and give one action to create it.
- **Errors:** what failed + what to do next, next to the field or action.
- **Numbers and dates:** thousands separators, units with a space, relative time in feeds ("3m ago"), absolute dates in tables.

## Components

- **Library:** ReUI (shadcn registry, style `<base>-<variant>`). One library per project; do not add HeroUI. Replace with the library and confirmed ReUI style from saas-ui-kickoff Step 3 / Step 3b (ReUI, HeroUI v3, UI SDK or Effect UI).
- **Gap components:** none. ReUI projects only: list any UI SDK Token Input, Trigger Menu, Image Cropper or Waterfall used; delete this line otherwise.
- **Buttons:** `button-primary` (ink) for the one main action per view; `button-secondary` (outlined) for the rest; ghost for toolbars.
- **Inputs:** `input-default`, label above, helper or error text below.
- **Cards:** `card` with 1px border, no shadow.
- **Badges:** `badge`, status color only for status.
- **Data grid:** `table-header` + `table-row`; numbers right-aligned `tabular-nums`; sortable headers expose `aria-sort`.

## Composition

Key views chosen in propose mode (saas-ui-kickoff `references/propose.md`). Build each view from its source; do not re-propose.

| View | Choice | Source | Rejected | Why |
| --- | --- | --- | --- | --- |
| _none yet_ | | | | |

## Do's and Don'ts

- Do keep one accent use per view and one primary button per view.
- Do use real, specific copy and data shapes in every state (empty, loading, error).
- Don't use gradients, glows, glassmorphism or gradient text in app UI.
- Don't put an eyebrow label above headings or a colored side bar on cards.
- Don't mix radius families or go above 600 weight in app screens.
- Don't animate layout properties or exceed 250ms for interaction feedback.
