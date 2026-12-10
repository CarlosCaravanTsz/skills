---
name: heroui-saas
description: Use when building SaaS screens (app layout, data grids, forms, KPI dashboards, empty states, toasts, auth, settings, pricing, onboarding) in a project whose DESIGN.md picks HeroUI v3; routes each screen to the right HeroUI or HeroUI Pro component, proposes 2–3 Pro compositions for key views, and applies DESIGN.md tokens.
---

# HeroUI v3 for SaaS screens

Precondition: `DESIGN.md` exists and its `## Components` names HeroUI (run `saas-ui-kickoff` first). If it names ReUI, stop and use `reui-saas`.

Precedence: `DESIGN.md` > this skill > `saas-ui-audit`.

Official sources (read, do not copy): `https://heroui.com/react/llms.txt`, `https://heroui.pro/docs/react/llms.txt`, HeroUI's own DESIGN.md `https://heroui.com/react/DESIGN.md` (Apache-2.0), OSS skill `curl -fsSL https://heroui.com/install | bash -s heroui-react`, OSS MCP `npx -y @heroui/react-mcp@latest`, Pro MCP `https://mcp.heroui.pro/mcp` (header `x-heroui-personal-token`). Use the MCP's `get_component_docs` for exact props; this skill decides which component and how it must look.

## Requirements

| Item | Value |
| --- | --- |
| Stack | React 19, Tailwind CSS v4, `@heroui/react` + `@heroui/styles` 3.x (tested 3.2.8), Next.js or Vite |
| HeroUI Pro | `@heroui-pro/react` (tested 1.0.1), CLI `heroui-pro` |
| Env vars | `HEROUI_AUTH_TOKEN`: CI/CD token, the only token the install CLI accepts headless. `HEROUI_PERSONAL_TOKEN`: personal token for MCP and agent skills only. Never write either value into a tracked file, a log or chat. |

## Step 1. Install

```bash
npm i @heroui/styles @heroui/react
```

HeroUI Pro, pick the row that matches the machine:

| Machine | Command |
| --- | --- |
| Developer laptop with a browser | `npx heroui-pro@latest login` (GitHub), then `npx heroui-pro@latest install react -y` |
| CI, cloud agent, headless box | `HEROUI_AUTH_TOKEN="$<CI_CD_SECRET>" npx heroui-pro@latest install react -y` |

Headless install verified (CLI 1.0.1, npm 11): the CLI adds `@heroui-pro/react`, downloads the artifacts with the token, installs peers (`react-aria`, `react-stately`, `recharts`, `motion`, `tailwind-variants`…) and writes no token to `package.json`, `.npmrc` or disk. No `.npmrc` is needed.

Check: `ls node_modules/@heroui-pro/react/dist` lists `components css index.js`, and the CLI ends with `HeroUI React Pro v<x> installed successfully`.

| Error | Meaning |
| --- | --- |
| `Invalid or inactive CI/CD license key` | the secret is not the CI/CD token (a personal token fails here); get the CI/CD token from heroui.pro → Dashboard → Tokens (owner/admin only) |
| `Sign in to finish installing` / `Artifacts missing` | no `HEROUI_AUTH_TOKEN` and no login session; `HEROUI_PERSONAL_TOKEN` is not read by the install CLI |
| npm `install-scripts … not yet covered by allowScripts` | harmless warning (npm 11 skips postinstall); the CLI downloads artifacts itself. Judge by the last CLI line, not the warning |
| `OS keyring unavailable` | harmless on headless Linux; `HEROUI_AUTH_TOKEN` bypasses the keyring |

Also install: `npm i @gravity-ui/icons next-themes` (icons used by all HeroUI Pro examples; theme switching). Verify an icon exists before using it: `node -e 'import("@gravity-ui/icons").then(m=>console.log("Truck" in m))'` (e.g. `Truck` does not exist; `Boxes3`, `Box`, `House`, `Gear`, `Bell`, `ChartColumn` do).

Optional peers (install only for the components you use): `maplibre-gl`, `shiki`, `@number-flow/react`, `react-resizable-panels`, `embla-carousel-react`.

## Step 2. Theme from DESIGN.md

1. Generate: `node <saas-ui-kickoff>/scripts/design-to-theme.mjs design-tokens.json heroui > app/design-theme.css`.
2. Main CSS, in this order:

```css
@import "tailwindcss";
@import "@heroui/styles";
@import "@heroui-pro/react/css";
@import "./design-theme.css";
```

3. Dark mode: HeroUI switches on `.dark` or `[data-theme="dark"]`, not on the media query. Delete the scaffold's `@media (prefers-color-scheme: dark)` block. Wrap the app in `ThemeProvider` from `next-themes` with `attribute="class" defaultTheme="system" enableSystem`, put `suppressHydrationWarning` on `<html>`, and render `<Toast.Provider />` once inside the same client `Providers` component.
4. Fonts: load DESIGN.md's sans/mono (next/font) and map them in `@theme inline { --font-sans: …; --font-mono: …; }`.

What the generated file does (do not hand-edit; regenerate):

| HeroUI default | Generated override | Why |
| --- | --- | --- |
| `--accent` paints primary buttons | `.button--primary` uses `--foreground` when DESIGN.md `primary` ≠ `accent` | DESIGN.md primary is ink; accent stays for focus, links, selection |
| secondary button text in accent | `.button--secondary` text `--foreground` | one accent use per view |
| `--radius` 0.5rem → cards and buttons 24px (`3×`) | `--radius` = `rounded.lg ÷ 3`, `--field-radius` = `rounded.md`, buttons `rounded.md` | DESIGN.md radius family |

Check: screenshot shows the primary button in ink and cards at `rounded.lg`.

## Step 3. Route each screen

Key views (pipeline, calendar, movements…): if `DESIGN.md` → `## Composition` has the view, build from that composition. If not, run propose mode first: options per archetype in [references/archetypes.md](references/archetypes.md), flow in `saas-ui-kickoff` → `references/propose.md`.

Everything else: details, anatomy and anti-patterns per row: [references/categories.md](references/categories.md).

| SaaS need | Pick | Alternative | Import |
| --- | --- | --- | --- |
| App shell | `AppLayout` + `Sidebar` (Pro) | `Navbar` (Pro) for top-nav apps | `import { AppLayout, Sidebar, Navbar } from "@heroui-pro/react"` |
| Data table | `DataGrid` (Pro) | `Table` (OSS) | `import { DataGrid } from "@heroui-pro/react"` |
| Forms | `TextField` + `Form` (OSS) | `Select`, `NumberField`, `InputOTP` (OSS) | `import { Form, TextField } from "@heroui/react"` |
| KPIs / dashboard | `KPI` + `KPIGroup` (Pro) | `Widget` + `AreaChart` (Pro) | `import { KPI } from "@heroui-pro/react/kpi"`; `import { KPIGroup, Widget } from "@heroui-pro/react"` |
| Empty / loading | `EmptyState` (Pro) | `Skeleton`, `Spinner` (OSS) | `import { EmptyState } from "@heroui-pro/react"` |
| Feedback | `Toast` (OSS) | `Modal`, `AlertDialog` (OSS) | `import { toast, Toast } from "@heroui/react"` |
| Auth | recipe: `Card` + `Form` + `TextField` + `Button` (+ `InputOTP`) | – | see categories.md §7 |
| Settings | `CellSwitch` / `CellSelect` + `ItemCard` (Pro) | `Switch`, `Tabs`, `Fieldset` (OSS) | `import { CellSwitch, CellSelect, ItemCard } from "@heroui-pro/react"` |
| Pricing / landing | recipe: `Card`, `Tabs` (billing toggle), `Accordion` (FAQ) | – | see categories.md §9 |
| Onboarding | `Stepper` (Pro) | `ProgressBar` (OSS) | `import { Stepper } from "@heroui-pro/react"` |

Rules:
- Layout components are client components: put the `AppLayout`/`Sidebar`/`Navbar` shell in a file with `"use client"` and import it from the server `page.tsx`.
- `KPIGroup` styles only its direct children. Render `KPI` and `KPIGroup.Separator` as direct children (no wrapper `div`, `Fragment` with key is fine). Orientation is a prop, not responsive: for 4 KPIs render `<KPIGroup className="hidden md:flex">` and `<KPIGroup className="md:hidden" orientation="vertical">` from one shared children array.
- `Sidebar.Trigger` and every icon-only button need an `aria-label` (`<Sidebar.Trigger aria-label="Toggle sidebar" />`); the docs demos omit it and `saas-ui-audit` A11Y-2 fails.
- Render the nav twice: `<Sidebar>` for desktop and `<Sidebar.Mobile>` for the sheet; share the menu in one component.
- `DataGrid` needs `aria-label` or `aria-labelledby`, `columns`, `data`, `getRowId`. Empty data: `renderEmptyState={() => <EmptyState size="sm">…</EmptyState>}`. Put money/counts in `cell` with `tabular-nums`.
- Compound API: `<KPI><KPI.Header><KPI.Title/>…`. Read the component's docs before composing; never guess subcomponent names.
- Subpath-only components (charts, `KPI`, `Map`, `CodeBlock`…) import from `@heroui-pro/react/<name>`, not the barrel.
- Files that use HeroUI components need `"use client"` in Next App Router.
- Icons: one set for the whole app (HeroUI docs use `@gravity-ui/icons`; lucide is fine). Never emoji.

## Step 4. Adapt to DESIGN.md

| Check | Rule |
| --- | --- |
| No raw palette colors | `rg -n '\b(bg|text|border)-(red|green|blue|amber|emerald|indigo|violet|purple|rose|sky|teal|gray|zinc|neutral|slate)-[0-9]{2,3}\b' app components` → HeroUI tokens (`bg-surface`, `text-muted`, `text-success`, `bg-accent-soft`) |
| Status | `Chip color="success|warning|danger"`, `KPI.Trend trend="up|down|neutral"`; never color-only |
| One primary per view | one `variant="primary"`; others `secondary`, `tertiary` or `ghost` |
| Radius | no `rounded-3xl`/`rounded-2xl` overrides on cards or buttons beyond what the theme gives |
| Docs-demo leftovers | replace `HeroUI`/`JG` brand names, `bg-accent` logo tiles with white text, Title Case labels; keep one `variant="primary"` button per view |
| Copy | sentence case (docs examples use Title Case: rewrite), verb + object buttons |
| Data | real-looking product data; numbers through `KPI.Value` / `NumberValue` or `tabular-nums` |

## Step 5. Done

- [ ] `npx tsc --noEmit`, `npm run lint` and `npm run build` pass (no lint ignores needed: library code lives in `node_modules`)
- [ ] Toast fires: click the action in a browser and confirm the toast text is visible
- [ ] Every list/table/dashboard section has loading, empty and error states
- [ ] Run `saas-ui-audit`; it must pass
