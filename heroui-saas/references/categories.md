# HeroUI categories: when, anatomy, tokens, anti-patterns

Component names verified against the HeroUI Pro MCP `list_components` on 2026-12-07 (Pro 69, OSS 73 components). Get props with the MCP tool `get_component_docs`; this file only fixes the choice and the look.

## 1. App shell: `AppLayout` + `Sidebar` (Pro)

| | |
| --- | --- |
| When | Any signed-in product with 4+ sections. `AppLayout` = full-height sidebar + sticky navbar + content (+ optional right panel). `Sidebar` = collapsible groups, rail mode, sheet on mobile. Top-nav-only apps: `Navbar`. |
| Anatomy | `<AppLayout navbar={<Navbar…/>} sidebar={<AppSidebar/>}>{page}</AppLayout>` where `AppSidebar` returns `<><Sidebar>(Header, Content, Footer, Rail)</Sidebar><Sidebar.Mobile>(Header, Content)</Sidebar.Mobile></>` |
| Menu | `Sidebar.Group` > `Sidebar.Menu aria-label defaultExpandedKeys` > `Sidebar.MenuItem id href textValue isCurrent` > `MenuIcon`, `MenuLabel` (+ `MenuTrigger`/`MenuIndicator` for groups), `MenuChip` (badge), `Submenu` |
| Navbar | `<Navbar maxWidth="full"><Navbar.Header><AppLayout.MenuToggle/><Sidebar.Trigger aria-label/><Breadcrumbs/><Navbar.Spacer/><Navbar.Content>…` |
| Tokens | sidebar on `--background`, content on `--background`, cards on `--surface`; selected item uses `--default`; accent only for focus |
| Anti-patterns | colored sidebar fill; two navs for the same level; emoji icons |

## 2. Data table: `DataGrid` (Pro) / `Table` (OSS)

| | |
| --- | --- |
| When | `DataGrid`: sort, selection, resize, pinned columns, reorder, virtualization, async loading. `Table` (OSS) when only sort/select is needed. |
| Anatomy | `<DataGrid aria-labelledby columns={DataGridColumn<T>[]} data={rows} getRowId={(r) => r.id} variant="secondary" renderEmptyState={…}/>` (type `DataGridColumn` from `@heroui-pro/react`) |
| Columns | `{ id, header, accessorKey, isRowHeader, allowsSorting, align: "end", cell: (row) => node, cellClassName }`; exactly one `isRowHeader` |
| Tokens | numbers right-aligned `tabular-nums`; status via `Chip`; ids in `font-mono` |
| Anti-patterns | raw `<table>`; centered numbers; color-only status; empty grid with no `EmptyState` |

## 3. Forms: `TextField` + `Form` (OSS)

| | |
| --- | --- |
| When | create/edit flows; `Select`, `NumberField`, `DatePicker`, `InputOTP` as needed |
| Tokens | fields use `--field-*` (generated from DESIGN.md); label above, `FieldError` below |
| Anti-patterns | placeholder as label; errors only in a toast |

## 4. KPIs / dashboard: `KPI` + `KPIGroup`, `Widget` + charts (Pro)

| | |
| --- | --- |
| When | overview screens. `KPI` (value, trend chip, optional sparkline; needs `recharts`), `KPIGroup` to share one surface with separators. `Widget` = dashboard card with header and chart. |
| Anatomy | `<KPI><KPI.Header><KPI.Title/></KPI.Header><KPI.Content><KPI.Value value={n} style="percent"/><KPI.Trend trend="up">12%</KPI.Trend></KPI.Content></KPI>`; `KPI.Value` takes `style` (`decimal`/`percent`/`currency`), `currency`, `maximumFractionDigits`; percent values are fractions (0.946 = 94.6%) |
| Group | `<KPIGroup>` children = `KPI` and `KPIGroup.Separator` only (see SKILL.md rules); `orientation="vertical"` for mobile |
| Tokens | chart series `--chart-1…5`: accent first, then neutrals |
| Anti-patterns | hero-metric template; more than 5 KPIs in a row; rainbow series |

## 5. Empty and loading: `EmptyState` (Pro), `Skeleton` (OSS)

| | |
| --- | --- |
| Anatomy | `<EmptyState><EmptyState.Header><EmptyState.Media variant="icon"/><EmptyState.Title/><EmptyState.Description/></EmptyState.Header><EmptyState.Content>{one action}</EmptyState.Content></EmptyState>` |
| Anti-patterns | two equal-weight buttons; "No data" with no action; full-page spinner |

## 6. Feedback: `Toast`, `Modal`, `AlertDialog` (OSS)

| | |
| --- | --- |
| When | toast for finished background work; `AlertDialog` for destructive actions; `Modal` for short focused tasks |
| Setup | `<Toast.Provider />` once in the client `Providers`; call `toast.success("Title", { description })` (also `.info`, `.warning`, `.danger`) from `onPress` handlers |
| Anti-patterns | toast for validation errors; destructive confirm in a plain `Modal` |

## 7. Auth: recipe (no auth component exists)

```
Card (max-w-sm, centered, surface)
├─ Card.Header: product mark + title "Sign in to <Product>" + one-line description
├─ Form
│  ├─ TextField type=email (label "Work email")
│  ├─ TextField type=password (label "Password") + Link "Forgot password?"
│  └─ Button variant=primary fullWidth "Sign in"
├─ Separator "or"
├─ Button variant=secondary fullWidth (provider icon + "Continue with Google")
└─ Card.Footer: "No account? Create one" Link
2FA step: InputOTP (6 digits) + Button "Verify"
```

Anti-patterns: photo/gradient background; provider buttons louder than the primary action.

## 8. Settings: `CellSwitch` / `CellSelect` / `CellSlider` + `ItemCard` (Pro)

| | |
| --- | --- |
| When | preference rows. Group rows by topic; page layout from `Tabs` (OSS) with one panel per section |
| Anatomy | `<CellSwitch isSelected onChange><CellSwitch.Trigger><CellSwitch.Label/><CellSwitch.Control/></CellSwitch.Trigger></CellSwitch>`; `<ItemCard><ItemCard.Icon/><ItemCard.Content><ItemCard.Title/><ItemCard.Description/></ItemCard.Content><ItemCard.Action/></ItemCard>` |
| Anti-patterns | one save button for unrelated sections; destructive actions without `AlertDialog` |

## 9. Pricing / landing: recipe (no marketing blocks exist)

```
Section: heading (headline-display) + one-line subhead + primary CTA
Tabs: "Monthly" | "Yearly" (billing toggle)
Grid of 3 Card: plan name, price (tabular-nums), 4–6 feature rows with check icons, one CTA per card
  middle plan: same card, Chip "Most popular"; only that card's CTA is primary
Accordion: 5–8 FAQ items
```

Anti-patterns: eyebrow above the heading; gradient text; three identical icon cards as the page structure.

## 10. Onboarding: `Stepper` (Pro)

| | |
| --- | --- |
| Anatomy | `<Stepper currentStep onStepChange><Stepper.Step><Stepper.Indicator/><Stepper.Content><Stepper.Title/></Stepper.Content><Stepper.Separator/></Stepper.Step>…</Stepper>` |
| Anti-patterns | optional steps that cannot be skipped; progress lost on back |
