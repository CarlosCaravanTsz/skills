---
name: ui-sdk-saas
description: Use when building SaaS screens (app shell, tables, forms, KPI dashboards, empty states, toasts, auth, settings, pricing, onboarding) in a project whose DESIGN.md picks UI SDK (@ui-sdk/*, headless); routes each screen to UI SDK parts and styles them from DESIGN.md tokens.
---

# UI SDK for SaaS screens

Precondition: `DESIGN.md` exists and its `## Components` first bullet names UI SDK (run `saas-ui-kickoff` first). If it names ReUI or HeroUI, stop and use that skill. Exception: a ReUI project may add the UI SDK gap components listed in `reui-saas`; then follow only Step 1 and the "Gap components for ReUI projects" section of [references/categories.md](references/categories.md).

Precedence: `DESIGN.md` > this skill > official `ui-sdk` skill for API details > `saas-ui-audit`.

UI SDK ships behavior only: no styles, no table, no card, no charts. Tabular data always goes through `templates/DataGrid.tsx` (TanStack Table, headless, MIT). The look comes from `templates/saas-base.css` + `templates/ui-sdk-parts.css`, which read the `--ds-*` variables generated from DESIGN.md.

## Requirements

| Item | Value | Check |
| --- | --- | --- |
| Packages | `@ui-sdk/core` + one adapter, exact same version (tested `0.1.0-beta.24`) | `npm ls @ui-sdk/core` |
| React adapter (default) | React ≥ 19, `@types/react` ≥ 19.2.10 | `npm ls react` |
| Other adapters | `@ui-sdk/vue` (Vue ≥ 3.5, Nuxt module), `@ui-sdk/svelte` (≥ 5.33), `@ui-sdk/solid` (solid-js 2), `@ui-sdk/angular` (21/22), `@ui-sdk/web` (lags one beta) | |
| Fonts | DESIGN.md families as static `@fontsource/<family>` (family name must equal DESIGN.md's; `@fontsource-variable/*` registers `"<Family> Variable"`) | |
| Licence | Apache-2.0 (vercel-labs/ui) | |

## Step 1. Install (once)

```bash
npm i -E @ui-sdk/react@0.1.0-beta.24 @ui-sdk/core@0.1.0-beta.24      # or the adapter for your framework
npx skills@latest add vercel-labs/ui --skill ui-sdk                    # official API skill, if the agent supports skills
npm i -E @fontsource/inter@5 @fontsource/jetbrains-mono@5             # DESIGN.md families
npm i -E @tanstack/react-table@9.3.1                                    # data grid (MIT); @tanstack/<framework>-table for other adapters
```

- Pin exact versions (`-E`): betas change APIs between releases. Upgrade deliberately, then re-run the audit.
- API source of truth: `node_modules/@ui-sdk/react/docs/llms.txt`, then `docs/components/<name>.md` for each component you use. Do not read `dist/*.js`.
- If a release-age policy blocks the install, stop and report; do not change the policy.

## Step 2. Theme and base CSS (once)

1. Generate: `node <saas-ui-kickoff>/scripts/design-to-theme.mjs design-tokens.json headless > src/design-theme.css`.
2. Copy `templates/saas-base.css` and `templates/ui-sdk-parts.css` into `src/`, and `templates/DataGrid.tsx` when a view shows tabular data.
3. Global stylesheet, in this order:

```css
@import "@ui-sdk/core/layer.css";        /* first: declares the ui-sdk cascade layer */
@import "@fontsource/inter/400.css";     /* + 500, 600, mono 400 */
@import "./design-theme.css";
@import "./saas-base.css";
@import "./ui-sdk-parts.css";
```

With Tailwind, `layer.css` goes above `@import "tailwindcss"`; map `--ds-*` into `@theme inline` if you want utilities (`--color-surface: var(--ds-surface)`).

4. Do not import `@ui-sdk/core/web.css`: it is the library's default look and fights DESIGN.md.
5. Dark mode: the theme applies dark on `.dark`, `[data-theme="dark"]`, or the OS setting (unless `.light`). No provider needed; a theme switch sets the class on `<html>`.
6. Check: `rg -c -- '--ds-bg' src/design-theme.css` prints `3`.

## Step 3. Route each screen

Details, composition recipes and anti-patterns per row: [references/categories.md](references/categories.md).

| SaaS need | UI SDK parts | Gap filled by |
| --- | --- | --- |
| App shell | Drawer (mobile nav), Command (palette), Menu (user menu), Tooltip | `templates/AppShell.tsx` (sidebar, topbar, ToastRegion) |
| Tables | Menu (row actions), Select / Combobox (column filters), Checkbox (select), Pagination | `templates/DataGrid.tsx` (TanStack Table v9: sorting, column filters; never raw `<table>` in a view) |
| Forms | Field, Label, Input, Textarea, Number Input, Select, Combobox, Checkbox, Radio, Switch, Date Picker, File Input, Token Input, OTP/Password Input | `.field`, `.input` classes |
| Dashboard / KPIs | Meter, Progress, Segmented Control (range), Tabs | `.kpi-group` markup; inline SVG or Recharts for charts |
| Empty / loading | Progress | `.empty`, `.skeleton` |
| Feedback | Toast (`toast.success(…)`), Alert Dialog, Tooltip | – |
| Auth | Field, Input, Password Input, OTP Input, Button | auth library for the flow |
| Settings | Tabs, Switch, Field, Select, Segmented Control, Preferences, Alert Dialog | two-column section layout |
| Pricing / landing | Segmented Control (billing period), Accordion (FAQ), Navigation Menu | owned markup |
| Onboarding | Progress, Tabs/Segmented Control as steps, Dialog | step list markup |

Rules for every screen:
- Import each component from its entry (`@ui-sdk/react/menu`), never the package root or `@ui-sdk/core/internal/*`.
- Change a part's element with `render`, never an `as` prop.
- Name every control: label part, or `aria-label` on icon-only triggers (`DrawerTrigger`, `MenuTrigger`, `ToastClose`).
- Style through classes on parts plus `data-slot` / state attributes (`data-open`, `data-highlighted`, `data-starting-style`, `data-ending-style`). Never generated ids, never inline styles for state.
- Never hand-roll a `role=` the library ships (listbox, menu, dialog, tablist, switch, slider, radiogroup, toolbar, tree, combobox). `saas-ui-audit` HL-1 fails it.
- Next.js App Router: files that use UI SDK parts with handlers need `"use client"`.

## Step 4. Make it premium (verified fixes)

| Symptom | Fix |
| --- | --- |
| Menu/Select/Combobox popup has browser border and padding | give the content class border, padding, background, radius (`.menu` in `ui-sdk-parts.css`) |
| Toast stack sits in the page flow or animates 400ms | `.toast-region` is `position: fixed` with stack vars; durations use `var(--ds-duration)` (docs demo uses 400ms; DESIGN.md caps 250ms) |
| Drawer jumps or double-animates | leave `translate` and backdrop opacity to the library; style size, surface, border only |
| Menu button shows on desktop | `.mobile-only` must stay the last rule in `saas-base.css` (it beats `.btn` by order) |
| Mobile page scrolls sideways from a grid | `.dg-viewport` needs `position: relative` so `.sr-only` children stay inside the scroll box (in template) |
| TanStack v8 snippets (`useReactTable`, `getCoreRowModel`) fail on v9 | v9 is `useTable({ features, columns, data })` with `tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel(), ... })`; read `node_modules/@tanstack/react-table/skills/getting-started/SKILL.md` |
| Grid re-sorts or loses state every render | `columns`, `data` and filter arrays must be stable: module scope or `useMemo`, never `x ?? []` inline |
| Test `getByText("Saved")` finds 2 elements | the toast region announces through a live region; use `{ exact: true }` and `.first()` |
| Fonts fall back to system | `@fontsource-variable/inter` registers "Inter Variable"; use static `@fontsource/inter` or set DESIGN.md's family to the registered name |

Then apply DESIGN.md: one `.btn-primary` per view; status as `.badge[data-tone]`; numbers `.num` right-aligned; sentence-case copy.

## Step 5. Done

- [ ] `npx tsc --noEmit` passes (with `"files": []` + references, run `npx tsc -b`)
- [ ] `npm run build` passes
- [ ] Every interactive part works in a browser: open/close Drawer with Escape, Menu with arrows + Enter, toast appears
- [ ] Every list screen has loading, empty and error states
- [ ] `saas-ui-audit` passes (grep-checks detect `ui-sdk`; LAY-4 fails any `<table>` outside `DataGrid.tsx`)
