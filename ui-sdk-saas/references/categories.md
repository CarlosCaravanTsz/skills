# UI SDK categories: parts, recipe, tokens, anti-patterns

Component names from `@ui-sdk/react` 0.1.0-beta.24 docs (2026-12-08). Read `node_modules/@ui-sdk/react/docs/components/<name>.md` before writing each part. Classes refer to `templates/saas-base.css` and `templates/ui-sdk-parts.css`; tokens are `--ds-*` from DESIGN.md.

## 1. App shell

| | |
| --- | --- |
| Parts | Drawer (`side="left"`, `preventEdgeSwipe`) for mobile nav; Command for a palette; Menu for the user/workspace menu; Tooltip on icon buttons |
| Recipe | `templates/AppShell.tsx`: `.app` grid (240px sidebar + main), native `<nav>` with `aria-current="page"`, `.topbar` (52px, sticky), Drawer below 768px, `ToastRegion` once |
| Tokens | sidebar `--ds-bg` + right border `--ds-border`; selected item `--ds-surface-muted` + `--ds-fg`; accent only on focus ring |
| Anti-patterns | colored sidebar fill; two nav systems for the same level; Navigation Menu as an app sidebar (it is for panel menus) |

## 2. Tables

| | |
| --- | --- |
| Parts | Menu (row actions, trigger `aria-label="Actions for <id>"`), Select or Combobox (column filters, in `.dg-toolbar` above the grid), Checkbox (row select), Pagination |
| Recipe | `templates/DataGrid.tsx`: TanStack Table v9 (`@tanstack/react-table@9.3.1`, MIT) with `rowSortingFeature` + `columnFilteringFeature`. Columns via `createColumnHelper<GridFeatures, Row>()` at module scope; `meta: { rowHeader: true }` on the id column, `meta: { align: "end" }` on numbers, `col.display({ id: "actions", meta: { label: "Actions" } })` for the Menu. Filters: UI SDK Select → `useMemo` `ColumnFiltersState` → `columnFilters` prop, plus an `aria-live` "n of m" count |
| ARIA / keyboard | table semantics (`th scope=col`, `th scope=row`), `aria-sort` on every sortable header, the header text is a `<button>` (Tab, Enter/Space cycles sort). Scroll region `role=region` + `aria-label`, focusable. Row Menu: Tab to trigger, Enter opens, arrows move |
| Tokens | header `--ds-surface-muted`, `label-sm`, 36px; rows 40px `body-sm` (= DESIGN.md `components.table-header` / `table-row`, mirrored in `--dg-head-height` / `--dg-row-height`); sticky header; numbers `tabular-nums`; row hover 60% `--ds-surface-muted` |
| Anti-patterns | raw `<table>` in a view (audit LAY-4); `role="grid"` by hand without arrow-key nav; zebra + borders + hover together; centered numbers; color-only status; v8 APIs (`useReactTable`) |

## 3. Forms

| | |
| --- | --- |
| Parts | Field + Label (label, description, error), Input, Textarea, Number Input (`step={0.01}` for money), Password Input, Select, Combobox, Autocomplete, Checkbox, Radio, Switch, Slider, Date Input / Date Picker, Time Input, File Input, Token Input |
| Recipe | native `<form>`; `.field` > label part `.field-label` > control `.input` > `.field-error`; submit via Field validation (docs `forms.md`) |
| Tokens | control 32px, `--ds-radius-md`, border `--ds-border-strong`, focus ring `--ds-ring`; invalid border `--ds-error` |
| Anti-patterns | placeholder as label; validation only on submit for long forms; native `<select>` (audit LAY-4) |

## 4. Dashboard / KPIs

| | |
| --- | --- |
| Parts | Meter (quota, capacity), Progress, Segmented Control (date range), Tabs (views), Waterfall (traces) |
| Recipe | `<section class="kpi-group" aria-label="Key metrics">` > 4× `.kpi` (`.kpi-label`, `.kpi-row` > `.kpi-value` + `.trend[data-trend=up|down]` with `aria-label`). Grid: 4 → 2 (<1024px) → 1 (<480px). Charts: inline SVG sparkline; Recharts/visx only for real charts, colored with `--ds-accent` + `--ds-fg-muted` |
| Anti-patterns | hero-metric template (big number + gradient); a card per KPI with shadows; more than one accent series |

## 5. Empty / loading

| | |
| --- | --- |
| Parts | Progress (determinate work) |
| Recipe | `.empty` (dashed border, icon tile, title, one-line reason, one secondary action); `.skeleton` blocks shaped like the final content |
| Anti-patterns | spinner for page loads; empty state without an action; illustrations that aren't from DESIGN.md |

## 6. Feedback

| | |
| --- | --- |
| Parts | Toast: `ToastRegion` once (children render `Toast` > `ToastTitle`, `ToastDescription`, `ToastClose`), call `toast.success/info/warning/error/loading("Title", { description })` from handlers. Alert Dialog for destructive confirms (`AlertDialogClose value="confirm"`) |
| Tokens | toast surface `--ds-surface`, border `--ds-border`, `--ds-radius-lg`; `data-type="error"` may tint the border `--ds-error` |
| Anti-patterns | toast for errors that need action (use inline error); multiple regions |

## 7. Auth

| | |
| --- | --- |
| Parts | Field, Input, Password Input, OTP Input, Button |
| Recipe | centered `.card` 400px wide on `--ds-bg`; one `.btn-primary`; provider buttons `.btn-secondary`; flow logic from the auth library |

## 8. Settings

| | |
| --- | --- |
| Parts | Tabs (sections), Switch, Field, Select, Segmented Control, Preferences (saved theme/density), Alert Dialog (delete) |
| Recipe | two-column rows: label + `.field-description` left (1/3), control right; destructive zone last with `.btn-secondary` that opens Alert Dialog |

## 9. Pricing / landing

| | |
| --- | --- |
| Parts | Segmented Control (monthly/yearly), Accordion (FAQ), Navigation Menu (marketing nav), Carousel (logos/testimonials) |
| Recipe | 3 plan `.card`s, middle highlighted by border `--ds-primary` only; type from DESIGN.md `headline-display` |

## 10. Onboarding

| | |
| --- | --- |
| Parts | Progress (step n of m), Tabs or Segmented Control as steps, Dialog |
| Recipe | step list + one task per screen; build a true stepper from core behaviors per the official skill's `create-component.md` |

## Gap components for ReUI projects

The only UI SDK parts a ReUI project may add (checked against `https://reui.io/llms.txt`, 2026-12-08):

| UI SDK part | Why ReUI can't cover it |
| --- | --- |
| Token Input | mixed text + tokens (AI prompt boxes, `@file` chips); ReUI has no equivalent |
| Trigger Menu | `@`, `/`, `#` suggestions at the caret; ReUI has none |
| Image Cropper | ReUI has none |
| Waterfall | request/trace timings on a shared time axis; ReUI Trace is agent steps, Gantt is scheduling |

Not gaps (use ReUI): Number Input (ReUI Number Field has steppers and a scrub area), Rating, Timeline, Color Picker, File Upload, Combobox, Command, Tree, Stepper.

Setup in a ReUI project: `npm i -E @ui-sdk/react@<ver> @ui-sdk/core@<ver>`; `@import "@ui-sdk/core/layer.css";` above `@import "tailwindcss"`; style parts with shadcn utilities (`bg-popover border-border rounded-md text-foreground data-highlighted:bg-accent`) so they match ReUI. No `saas-base.css`, no `--ds-*` theme.
