# Effect UI categories: kit modules, recipe, tokens, anti-patterns

Module names from `effect@4.2.1` (`effect/ui/kit`, 57 modules, 2026-12-08). Read each module's JSDoc (`node_modules/effect/dist/ui/kit/<Module>.d.ts`) before use. Classes refer to `templates/saas-base.css` and `templates/kit-parts.css`; tokens are `--ds-*` from DESIGN.md.

## 1. App shell

| | |
| --- | --- |
| Modules | NavigationLinks (`orientation: "vertical"`, `link({ element, active })` sets `aria-current` + `data-active`), Drawer (`swipeDirection: "left"`), Menu (user menu), Tooltip; `Route` + `BrowserRouter` for real routes |
| Recipe | `h.div.class("app")` > `h.aside.class("app-sidebar")` (brand, `Nav(h, "desktop", …)`, `.nav-footer`) + `h.div.class("app-main")` > `h.header.class("topbar")` (`MobileNav`, breadcrumb, actions) + `h.main.class("page")` |
| Tokens | sidebar `--ds-bg`, border `--ds-border`; active link `--ds-surface-muted`; accent only on focus |
| Anti-patterns | `h.div.attr("role", "navigation")` instead of `h.nav`; nav state duplicated in two Models |

## 2. Tables

| | |
| --- | --- |
| Modules | VirtualGrid (every grid, any row count), Menu or ContextMenu (row actions), Checkbox (selection, state in the Model), Select (filters) |
| Recipe | `templates/DataGrid.ts`: `DataGrid(h, { key, label, columns, rows: sortRows(filtered, columns, model.sort), getId, sort: model.sort, onSort: (sort) => Msg.ChangedSort({ sort }) })`. Model field `sort: GridSort`; columns at module scope as `GridColumn<Row, Msg>[]` with exact `width` px, `rowHeader: true` on the id column, `align: "end"` on numbers, `compare` on sortable columns; rows from a `Query` |
| ARIA / keyboard | VirtualGrid writes `role=table/rowgroup/row/cell`, `aria-rowcount`/`aria-colcount`/`aria-rowindex`/`aria-colindex` (header row = position 1). Header cells `role=columnheader` + `aria-sort`; header text is a `<button>` (Tab, Enter cycles none → asc → desc). The kit has no arrow-key grid nav, selection or sorting: keep table roles, never `role=grid` |
| Tokens | header 36px `--ds-surface-muted` `label-sm`, sticky; rows 40px (`HEAD_HEIGHT`/`ROW_HEIGHT` in DataGrid.ts = DESIGN.md `components.table-header` / `table-row`); numbers right-aligned `tabular-nums`; status `.badge[data-tone]` |
| Anti-patterns | `h.table` in a view (audit LAY-4); keys from list index; formatting money in the Model (format in the view); color-only status; unbounded `.dg-viewport` height |

## 3. Forms

| | |
| --- | --- |
| Modules | Form, Field (`field.root/label/control/error`), Fieldset, Input, NumberField, OTPField, Select, Combobox, Autocomplete, Checkbox, CheckboxGroup, RadioGroup, Switch, Slider, DateField, DatePicker, TimeField, FileDrop; `Validation` from `effect/ui` |
| Recipe | ai-docs `06_forms`; wrap Field + Input once as `TextField(h, { key, label, value, error, onUpdate })` (ai-docs `11_kit/20_styled-wrappers.ts` pattern) with classes `.field`, `.field-label`, `.input`, `.field-error` |
| Tokens | control 32px, `--ds-radius-md`, `--ds-border-strong`; `[data-invalid]` → `--ds-error`; focus `--ds-ring` |
| Anti-patterns | `h.select` (audit LAY-4); validation in the view; async checks outside Commands |

## 4. Dashboard / KPIs

| | |
| --- | --- |
| Modules | Meter, Progress, Tabs, ToggleGroup (range); `Query` per metric source |
| Recipe | `h.section.class("kpi-group").attr("aria-label","Key metrics")` > `h.div.class("kpi").key(id)` > `.kpi-label`, `.kpi-row` > `.kpi-value` + `h.span.class("trend").attr("data-trend", t).attr("aria-label", label)`; charts: `h.el("svg")` + `h.el("path")` sparkline with `stroke="currentColor"` on `--ds-accent` |
| Anti-patterns | one card per KPI with shadows; gradients; loading spinners per KPI (use `.skeleton` sized like the value) |

## 5. Empty / loading

| | |
| --- | --- |
| Modules | Progress; `AsyncResult` from `Query` |
| Recipe | view branches: initial/waiting → `.skeleton`; failure → inline error + retry `Button`; success with 0 rows → `.empty` (icon tile, title, reason, one secondary action) |

## 6. Feedback

| | |
| --- | --- |
| Modules | ToastProvider (`props: { limit: 3, swipeDirections: ["right"] }`), Toaster + ToasterRelay (services post toasts), AlertDialog, Tooltip |
| Recipe | `Root.ts` + `ToastList` from `Shell.ts`; from a component: `$.send(ToastProvider, { _tag: "RequestedAdd", toast: { id, title, description, type } })`; loading toast then `RequestedUpdate` with the same `id`; errors `priority: "high"` |
| Tokens | `.toast` surface `--ds-surface`, `--ds-radius-lg`; `[data-type="error"]` border `--ds-error` |

## 7. Auth

| | |
| --- | --- |
| Modules | Form, Field, Input, OTPField, Button; route guards with `Route` (monorepo `examples/ui/auth`) |
| Recipe | centered `.card` 400px; one `.btn-primary`; session in a Layer service |

## 8. Settings

| | |
| --- | --- |
| Modules | Tabs, Switch (view function, `onToggle`), Field, Select, AlertDialog; `UiAtom` for app-wide prefs (theme, density) |
| Recipe | two-column rows (label + description left, control right); destructive zone last behind AlertDialog |

## 9. Pricing / landing

| | |
| --- | --- |
| Modules | ToggleGroup (monthly/yearly), Accordion (FAQ), NavigationMenu; `HtmlServer` + `HtmlServerVite` for SSR/prerender |
| Recipe | 3 plan `.card`s, highlighted plan by `--ds-primary` border only; DESIGN.md `headline-display` |

## 10. Onboarding

| | |
| --- | --- |
| Modules | Progress, Tabs or ToggleGroup, Dialog |
| Recipe | current step in the Model; each step a child component emitting `Completed`; Progress shows n of m |

## Testing and DevTools

| Tool | Use |
| --- | --- |
| `Story` (`effect/ui/testing`) | test `update` with supplied Command results |
| `Scene` / `Play` (`effect/ui/html/testing`) | render and drive flows against in-memory Layers |
| DevTools overlay | `DevToolsVite.plugin({ overlay: { position: "BottomRight" } })`; `vite dev` only; Pick, timeline, Model diffs |
| DevTools MCP | `DevToolsVite.plugin({ dispatch: true })` lets agents read the log and send Messages (dev only) |
