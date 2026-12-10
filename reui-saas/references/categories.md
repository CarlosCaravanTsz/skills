# ReUI categories, 27 primitives & craft rules

Item names verified via `shadcn view` (2026-12-07) and `https://reui.io/llms.txt` / `llms-full.txt` (2026-12-09). Pro items require `REUI_LICENSE_KEY` (`SKILL.md` Step 1). "stock" = `shadcn/ui` component, installed by bare name.

## 1. App shell (36 Pro variants + free sidebar)

| | |
| --- | --- |
| When | Any signed-in product with 4+ sections. Default: `app-shell-1` (collapsible icon rail, workspace switcher, nested nav, user menu). Specialized shells: `app-shell-2` (floating + Cmd+K), `app-shell-7` (org/app/env switcher + status), `app-shell-10`/`17`/`18`/`21` (AI/agent workspaces), `app-shell-11` (ops workbench + resizable bottom pane), `app-shell-26` (security console), `app-shell-30` (sidebar-free top nav), `app-shell-35` (whiteboard shell), `app-shell-36` (observability + pinned pages). Free: `c-sidebar-2`. |
| Install | `npx shadcn@latest add @reui/app-shell-1 -y` → `components/blocks/app-shell-1/` (needs `next-themes`) |
| Tokens | Sidebar uses `--sidebar*` (mapped to `background`, `surface-muted`, `border`). Selected item: `bg-sidebar-accent` + `text-foreground`; accent color only on focus ring. |
| Adapt | Rename nav items in `data.tsx` to real product sections; 5–8 top-level items; icons from one set (`lucide-react` unless Ultimate icons are licensed). Render page content via `{children}`. |
| Anti-patterns | Two navigation systems for the same hierarchy level; emoji icons; colored sidebar fill; > 2 nesting levels. |

## 2. Data grid (free primitive + 70 Pro blocks in 9 sub-categories)

| | |
| --- | --- |
| When | Any structured record list with sort/filter/paginate. Use `@reui/data-grid` (TanStack Table v9) for custom tables, or pick from the 9 Pro sub-categories via MCP `search`: **Base (9)** (complete screens), **Advanced (30)** (in-cell sparklines/KPIs/trees), **Columns (5)** (visibility/pinning/density/permissions), **Drag & Drop (4)** (row/column/tree reorder), **Editing (6)** (inline CRUD & spreadsheet cell ranges), **Expansion (3)** (sub-rows & master-detail), **Filtering (4)** (faceted & filter builder), **Grouping (7)** (banded sections & subtotals), **Virtualization (2)** (infinite scroll for large datasets). |
| Install | `npx shadcn@latest add @reui/data-grid -y` (+ `@reui/data-grid-table @reui/data-grid-pagination @reui/data-grid-column-header`) or `npx shadcn@latest add @reui/data-grid-base-5 -y` |
| Tokens | Header `text-muted-foreground` `label-sm`; rows `body-sm`/`body-md`; numbers `tabular-nums` right-aligned; status via `Badge` mapped to `success`/`warning`/`destructive`. Row hover `bg-muted/50`. |
| Adapt | Define columns from product TypeScript types; IDs/codes in `font-mono`; absolute dates in tables. Keep toolbar directly above the grid. |
| Anti-patterns | Raw `<table>`; zebra stripes + borders + hover all at once; centered numeric columns; truncating the primary column; color-only status. |

## 3. Forms & wizards

| | |
| --- | --- |
| When | Create/edit flows. Stock `field` + `input` (+ `select`, `textarea`, `checkbox`); `c-field-7` (free validated settings form). Pro: `form-1`…`12` (grouped settings/admin forms with audit rails), `wizard-1`…`7` (multi-step validated flows). |
| Install | `npx shadcn@latest add field input -y` |
| Tokens | Control height 32px (`h-8`), `rounded-md`, label `label-md` above, helper/error `body-sm` below; error text `text-destructive`. |
| Anti-patterns | Placeholder as label; errors only in a toast; disabled submit with no explanation; multi-column forms on mobile. |

## 4. Dashboard / KPIs / charts (8 dashboards + 17 stats + 54 chart blocks)

| | |
| --- | --- |
| When | Overview & analytical screens. Full dashboards: `dashboard-1`…`8` (Pro). Modular composition: `stats-1`…`17` + 54 Pro chart blocks across **Area (4)**, **Bar (12)**, **Composed (6)**, **Line (6)**, **Pie (3)**, **Radial (3)**, **Sankey (3)**, **Slope (2)**, **Sparkline (11)**, **Status Tracker (4)** — or stock `chart` (Recharts) + `c-chart-*` (25 free examples). |
| Install | `npx shadcn@latest add @reui/dashboard-1 -y` (pulls `recharts`, `@tanstack/react-table`, `date-fns`, `sonner`) |
| Tokens | Chart series `--chart-1` (accent) first, then neutrals; KPI value `headline-lg` `tabular-nums`; delta badge `success`/`destructive` tint. Cards: 1px border, `rounded-lg`, no shadow. |
| Adapt | 3–5 KPIs max per row; each KPI states period ("vs last 30 days"). Remove sample charts that lack real product data. |
| Anti-patterns | Hero-metric template (giant number + tiny label + accent glow); decorative sparklines with no axis meaning; rainbow series; nested cards. |

## 5. Empty and loading

| | |
| --- | --- |
| When | Every list, table, canvas and dashboard section needs loading, empty, no-results and error states. Free: `c-empty-1` (basic), `c-empty-2` (no search results), `c-skeleton-5` (table skeleton). Pro: `empty-state-1`…`14`. |
| Install | `npx shadcn@latest add @reui/c-empty-1 skeleton -y` |
| Tokens | Icon in `bg-muted` 40px box; title `headline-md` or `label-md`; one `primary` action. |
| Anti-patterns | "No data" with no action; full-page spinner instead of layout-matched skeleton; illustrations larger than content area. |

## 6. Feedback & overlays

| | |
| --- | --- |
| When | `sonner` toast for completed background actions; `alert-dialog` for destructive/irreversible actions; `dialog` (`dialog-1`…`15` Pro) for short focused tasks; `sheet` (`sheet-1`…`24` Pro) for contextual record details and edit drawers. |
| Install | `npx shadcn@latest add sonner alert-dialog -y` and mount `<Toaster />` once in root layout |
| Anti-patterns | Toast for form validation errors; modal for info that fits inline; destructive confirmation in a plain `Dialog`. |

## 7. Auth

| | |
| --- | --- |
| When | Sign-in, sign-up, reset and 2FA screens. `auth-4` (framed card with providers), `auth-20` (centered with Google/Apple), or search `auth-1`…`20` via MCP `get_thumbnail`. Pair with `c-input-otp-*` for 2FA. |
| Install | `npx shadcn@latest add @reui/auth-4 -y` |
| Adapt | Wire to the real auth provider; keep one primary button; legal links in footer. |
| Anti-patterns | Gradient or photo backgrounds behind the form; social buttons louder than the primary action. |

## 8. Settings & governance

| | |
| --- | --- |
| When | Account, workspace, billing and access settings. `settings-7` (side tabs: profile, security, notifications, billing), `settings-3` (single page per-row controls), `solution-users-1`…`8` (roles, invites, audit log), `solution-billing-1`…`10` (plans, metering, invoices, dunning). |
| Install | `npx shadcn@latest add @reui/settings-7 -y` |
| Anti-patterns | One giant form with a single save button for unrelated sections; destructive actions without `alert-dialog`. |

## 9. Pricing & marketing

| | |
| --- | --- |
| When | Public marketing pages only (outside the app shell). `pricing-2` (plan comparison), `pricing-3` (per-seat), `hero-1`…`16`, `how-it-works-1`…`5`, `compare-1`…`3`, `cta-1`…`17`, `faq-1`…`6`, `blog-1`…`6`, `contact-1`…`6`. Preview candidates with MCP `get_thumbnail`. |
| Install | `npx shadcn@latest add @reui/pricing-2 -y` |
| Tokens | Marketing may use `headline-display`; keep `DESIGN.md` colors and radius. |
| Anti-patterns | Eyebrow label above hero heading; gradient text; three identical icon cards as whole page structure; dark hero in a light `DESIGN.md` without reason. |

## 10. Onboarding & intake

| | |
| --- | --- |
| When | First-run setup with 3+ steps. `onboarding-2` (six-step wizard with side stepper), `onboarding-1`…`9` (Pro), or free `@reui/stepper` + `c-questionnaire-*`. |
| Install | `npx shadcn@latest add @reui/onboarding-2 -y` |
| Anti-patterns | Unskippable optional steps; progress resetting on Back. |

## 11. All 27 free ReUI custom primitives (use before hand-rolling)

Install with `npx shadcn@latest add @reui/<slug> -y`; always read API via MCP `get_component` (or `https://reui.io/docs/components/base/<slug>.md`).

| Primitive slug | ReUI solves |
| --- | --- |
| `data-grid` | TanStack Table v9 grid: sort, filter, paginate, virtualize, pin, tree rows, inline edit, clipboard, i18n |
| `event-calendar` | Headless-first calendar (month/week/day/N-day/agenda), drag-and-drop, recurrence, timezones |
| `gantt` | Split tree + timeline panes, day-to-year zoom, drag/resize scheduling, progress, summary rollups |
| `kanban` | Drag-and-drop multi-column boards |
| `sortable` | Drag-and-drop vertical, grid and nested reordering |
| `filters` | Stepped filter builder with nested attributes, popover value editors and boolean query tree |
| `cascader` | Multi-level drill-down combobox with breadcrumbs, search and custom rows |
| `autocomplete` | Typeahead suggestion input |
| `date-selector` | Universal date/period selector with multiple period types and filter modes |
| `time-picker` | Hour/minute/second/AM-PM picker (popover or inline) with bounds, steps and i18n |
| `number-field` | Numeric input with steppers and scrub area |
| `phone-input` | International phone input with country picker and validation |
| `color-picker` | Saturation area, hue/opacity sliders, HEX/RGB/HSL/HSB/OKLCH, swatches, eyedropper |
| `emoji-picker` | Searchable virtualized emoji grid with shortcodes, skin tones, custom emoji |
| `signature-pad` | Pressure/speed-sized ink pad with undo/redo and PNG/JPEG/SVG/JSON export |
| `code-block` | Shiki syntax highlighting, streaming output, diffs, folding, per-line actions |
| `tree` | Hierarchical tree explorer |
| `timeline` | Chronological event feed / audit history |
| `stepper` | Multi-step guided workflow indicator |
| `scrollspy` | Active viewport section tracker for long docs/settings |
| `rating` | Read-only and interactive star rating |
| `file-type` | File extension/MIME icons (brand/mono/outline/solid/light, 6 sizes) |
| `icon-tile` / `icon-stack` | Neutral square icon surfaces and layered empty-state icon stacks (keep neutral per `DESIGN.md`) |
| `frame` | Structured framed container / header band around content |
| `alert` / `badge` | Extended semantic callouts and status badges (`success`, `warning`, `info`, `destructive`) |

Documented free pattern: `file-upload` (`c-file-upload-1..10`) for drag-and-drop multi-file uploads with progress.

## 12. Icons (Free/Pro vs Ultimate)

- **Free & Pro:** use a single icon library (`lucide-react`, matching shadcn/ReUI defaults). Never mix icon families on one screen.
- **Ultimate (`REUI_LICENSE_KEY` on Ultimate):** 667 ReUI icons across 4 styles (2,668 variants). Discover via MCP `search_icons` (batch concepts in one call) and install via `npx shadcn@latest add @reui/icons/<style>/... -y`.

## States (all categories)

| State | Minimum |
| --- | --- |
| Loading | Skeleton shaped like the final content |
| Empty | Clear statement of what belongs here + one primary action |
| Error | What failed + inline retry or next step |
| No results | Name the active filter/query + "Clear filters" action |
