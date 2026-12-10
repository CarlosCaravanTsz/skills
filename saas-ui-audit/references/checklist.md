# Anti-slop checklist

Binary checks. `r` = rendered (check-report.mjs), `g` = source grep (grep-checks.sh), `v` = look at the screenshot.

Sources (rules restated in our own words, not copied): ibelick/skills `baseline-ui` (MIT), pbakaus/impeccable craft floor (Apache-2.0), nextlevelbuilder/ui-ux-pro-max (MIT), leonxlnx taste-skill (MIT), ReUI official skill quality gates (MIT), WCAG 2.2.

## Tokens

| ID | How | Rule | Fix | Source |
| --- | --- | --- | --- | --- |
| TOK-1 | g | No raw Tailwind palette classes (`bg-blue-500`) | semantic token class (`bg-primary`, `text-success`) | ibelick, ReUI C3 |
| TOK-2 | g | No color literals in `className`/`style` | add a token to DESIGN.md, regenerate | DESIGN.md precedence |
| TOK-3 | g | No arbitrary radius (`rounded-[10px]`) | `rounded-sm/md/lg` from tokens | DESIGN.md precedence |
| TOK-4 | r | ≤ 2 font families rendered (sans + mono) | load fonts per DESIGN.md; remove extras | impeccable, leonxlnx |
| TOK-5 | r | No weight above 600 | 600 max for headings | saas-premium DESIGN.md |

## Motion

| ID | How | Rule | Fix | Source |
| --- | --- | --- | --- | --- |
| MOT-1 | g | No `transition-all` in owned code (rendered count is `info` only: library primitives exempt) | `transition-colors`, `transition-opacity`, `transition-transform` | ibelick, ReUI C1 |
| MOT-2 / MOT-2r | g, r | Interaction durations ≤ 250ms | `duration-150` / `duration-200` | ibelick (≤200ms feedback), DESIGN.md |
| MOT-3 | g | No bounce/overshoot easing | DESIGN.md easing tokens | ReUI C1, impeccable |
| MOT-4 | g | Never animate width/height/top/left/margin/padding | animate `transform`/`opacity` | ibelick, ui-ux-pro-max |
| MOT-5 | g | Custom `@keyframes` have a `prefers-reduced-motion` rule | add `@media (prefers-reduced-motion: reduce)` | ibelick, ui-ux-pro-max |

## Visual

| ID | How | Rule | Fix | Source |
| --- | --- | --- | --- | --- |
| VIS-1 / VIS-1r | g, r | No gradient text | weight or size for emphasis | impeccable, ibelick |
| VIS-2 / VIS-2r | g, r | No decorative gradients in app UI | flat surface tokens | ibelick |
| VIS-3 | g | No glow shadows (zero-offset colored halo) | border or soft offset shadow from DESIGN.md | impeccable, ibelick |
| VIS-4 | g | No one-sided colored stripe on rounded boxes | full border, tint or leading icon | impeccable |
| VIS-5 | g | No heavy backdrop blur as decoration | solid surface; blur only on overlays | impeccable |
| VIS-7 | r | No emoji as icons or in UI text | icon from the project's icon set | impeccable, ui-ux-pro-max |
| V-1 | v | At most one primary (filled) button visible per view | demote others to secondary/ghost | ibelick, DESIGN.md |
| V-2 | v | Accent color appears in ≤ 1 role per view (focus, selection, link or one series) | neutralize the rest | ibelick |
| V-3 | v | No card inside a card | remove inner border/background; use spacing | impeccable |
| V-4 | v | No eyebrow/kicker label above headings | delete it | impeccable |
| V-5 | v | Not the hero-metric template (huge number, tiny label, glow) | KPI at `headline-lg`, label + period, delta badge | impeccable |
| V-6 | v | One radius family per view | align to DESIGN.md `rounded.*` | DESIGN.md |
| V-7 | v | Clear hierarchy: page title > section titles > body, obvious on first look | adjust size/weight steps from type tokens | impeccable, leonxlnx |
| V-8 | v | Spacing groups related items tight and separates groups wider | 4px scale steps | impeccable |
| V-9 | v | Dark screenshot is a designed dark theme (no white surfaces, borders visible, text readable) | add/adjust `dark-*` tokens | ui-ux-pro-max |

## Typography and copy

| ID | How | Rule | Fix | Source |
| --- | --- | --- | --- | --- |
| TYP-1r | r | Numeric text in table cells (`td`, `[role=cell]`, `[role=gridcell]`) renders with `tabular-nums`; KPI values: check by eye | add `tabular-nums` | ibelick |
| TYP-2 / TYP-2r | g, r | No placeholder copy (lorem ipsum, John Doe) | product-specific sample data | impeccable, leonxlnx |
| V-10 | v | Sentence case; buttons are verb + object | rewrite labels | DESIGN.md Voice, impeccable |

## Layout

| ID | How | Rule | Fix | Source |
| --- | --- | --- | --- | --- |
| LAY-1 | r | No horizontal scroll at 390px or 1440px | min-w-0, wrap, responsive columns | ui-ux-pro-max |
| LAY-2 | g | `h-dvh` / `min-h-dvh`, never `h-screen` | replace | ibelick |
| LAY-3 | g | No arbitrary `z-[n]` | fixed z scale | ibelick |
| LAY-4 | g | No raw `<table>`/`h.table` or `<select>`/`h.select` in views, any library. Tabular data goes through the data grid: ReUI Data Grid, HeroUI Pro Data Grid / Table, UI SDK `DataGrid.tsx` (TanStack Table), Effect UI `DataGrid.ts` (VirtualGrid). Only the grid component file may emit table markup | data grid / Select component | ReUI C4 |
| V-11 | v | Mobile: navigation collapses, tables scroll inside their container, nothing clipped | fix responsive classes | ui-ux-pro-max |

## Accessibility

| ID | How | Rule | Fix | Source |
| --- | --- | --- | --- | --- |
| A11Y-1 | r | Text contrast ≥ 4.5:1 (≥ 3:1 for ≥ 24px or bold ≥ 18.66px) | darken text token or change surface | WCAG 1.4.3, ui-ux-pro-max |
| A11Y-2 | r | Icon-only buttons have `aria-label` | add label | ibelick, ReUI |
| A11Y-3 | r | Targets ≥ 24×24px on mobile, or no other target center within 24px (WCAG spacing exception); visually hidden inputs ignored | larger hit area (`size-8` / padding) or more spacing | WCAG 2.5.8 |
| A11Y-4 | g | No `outline-none` without a `focus-visible:` style on the same element | add `focus-visible:ring-2 ring-ring` | ui-ux-pro-max |
| A11Y-5 | r | `<img>` has `alt` | add alt (`alt=""` if decorative) | WCAG 1.1.1 |
| A11Y-6 | r | Exactly one `<h1>` per page | page title as h1 | WCAG 1.3.1 |

## Headless libraries (ui-sdk, effect-ui only)

| ID | How | Rule | Fix | Source |
| --- | --- | --- | --- | --- |
| HL-1 | g | No hand-written ARIA role the library ships (listbox, menu, dialog, tablist, switch, slider, radiogroup, toolbar, tree, combobox; as `role=` or `.attr("role", …)`) | use the library part | vercel-labs/ui `ui-sdk` skill |
| HL-2 | g | Import from public entries only (`@ui-sdk/react/<part>`, not the package root or `core/internal`; not `effect/ui/**/internal`) | per-entry import | vercel-labs/ui `ui-sdk` skill, effect exports map |

## States

| ID | How | Rule | Fix | Source |
| --- | --- | --- | --- | --- |
| V-12 | v | Each list/table has an empty state with one action (render it or show its route) | add Empty with CTA | ibelick, impeccable |
| V-13 | v/code | Loading state is a skeleton shaped like the content | add Skeleton | ibelick |
| V-14 | code | Destructive actions confirm with AlertDialog | replace Dialog/confirm() | ibelick, ReUI |

## Run

| ID | How | Rule | Source |
| --- | --- | --- | --- |
| RUN-0 | r | Every route returns 2xx | – |
| RUN-1 | r | No console errors | – |
| RUN-2 | cmd | `npm run typecheck`, `npm run lint`, `npm run build` pass | – |
