---
name: effect-ui-saas
description: Use when building SaaS screens (app shell, tables, forms, KPI dashboards, empty states, toasts, auth, settings, pricing, onboarding) in a project whose DESIGN.md picks Effect UI (effect/ui + effect/ui/kit, Elm-style components, not React); routes each screen to kit modules and styles them from DESIGN.md tokens.
---

# Effect UI for SaaS screens

Precondition: `DESIGN.md` exists and its `## Components` first bullet names Effect UI (run `saas-ui-kickoff` first). Effect UI is not React: no JSX, no React libraries in the same view.

Precedence: `DESIGN.md` > this skill > Effect's shipped `ai-docs` for API details > `saas-ui-audit`.

The kit ships behavior only (ARIA, focus, keyboard, data attributes). The look comes from `templates/saas-base.css` + `templates/kit-parts.css`, which read the `--ds-*` variables generated from DESIGN.md.

## Requirements

| Item | Value | Check |
| --- | --- | --- |
| Package | `effect` 4.2.x (tested 4.2.1). UI is inside it: `effect/ui`, `effect/ui/html`, `effect/ui/kit`. `@effect/ui` and `@effect/ui-kit` do not exist on npm (old snapshots of the archived Effect-TS/ui repo) | `npm ls effect` |
| DevTools (dev only) | `@effect/ui-devtools` + its optional peer `@effect/platform-node`, same version as `effect` | |
| TypeScript | `strict` + `exactOptionalPropertyTypes` required (tested TS 7.0.2) | `rg exactOptionalPropertyTypes tsconfig.json` |
| Bundler | Vite ≥ 8 (tested 8.4.1) | |
| Fonts | static `@fontsource/<family>` matching DESIGN.md's family names | |
| Licence | MIT (Effectful Technologies) | |
| API status | `@stability experimental`: pin exact versions | |

## Step 1. Install (once)

```bash
npm i -E effect@4.2.1 @fontsource/inter@5 @fontsource/jetbrains-mono@5
npm i -D -E @effect/ui-devtools@4.2.1 @effect/platform-node@4.2.1 vite typescript
cp <this skill>/templates/{tsconfig.json,vite.config.ts} .
```

- Without `@effect/platform-node`, `vite build` fails with `ERR_MODULE_NOT_FOUND … @effect/platform-node` (the DevTools Vite plugin imports it).
- API source of truth, in this order: `node_modules/effect/ai-docs/src/90_ui/<NN_topic>/LLMS.md` and the `.ts` examples next to it; kit JSDoc in `node_modules/effect/dist/ui/kit/<Module>.d.ts` (Anatomy table, data attributes, keyboard, example). Ignore ui.effect.website install steps: they point at the archived snapshots.
- `index.html` loads `/src/main.ts`; `main.ts` imports `./styles.css` and mounts the root:

```ts
import "./styles.css"
import { Effect, Layer } from "effect"
import { BrowserHost } from "effect/ui/html"
import { Root } from "./Root.ts"

Layer.launch(BrowserHost.mount(Root, {}, document.getElementById("root")!)).pipe(Effect.runFork)
```

## Step 2. Theme and base CSS (once)

1. Generate: `node <saas-ui-kickoff>/scripts/design-to-theme.mjs design-tokens.json headless > src/design-theme.css`.
2. Copy `templates/saas-base.css`, `templates/kit-parts.css`, `templates/Icon.ts`, `templates/Shell.ts`, `templates/Root.ts` into `src/`, and `templates/DataGrid.ts` when a view shows tabular data.
3. `src/styles.css`:

```css
@import "@fontsource/inter/400.css";     /* + 500, 600, mono 400 */
@import "./design-theme.css";
@import "./saas-base.css";
@import "./kit-parts.css";
```

4. Dark mode: dark applies on `.dark`, `[data-theme="dark"]`, or the OS setting (unless `.light`). Store a user choice in a Model and set the class on `<html>` from a Command.
5. Check: `rg -c -- '--ds-bg' src/design-theme.css` prints `3`.

## Step 3. Write components the Effect UI way

| Rule | How |
| --- | --- |
| One component = Model + Messages + pure `update` + `view` | `Html.component({ name, model: Schema.Struct(…), message: UiSchema.TaggedEnum(…) }).make({ init, update, view })` |
| Messages are past-tense facts | `ClickedExport`, `ChangedMobileNav`, `SucceededSaveNote` |
| Side effects only as Commands | `Command.make` or `Command.Service` + `$.run(…)`; result comes back as a Message |
| Data from `Query`, not the Model | `queries: { … }` entry; branch the view on its `AsyncResult` for loading/error/empty |
| Stateless kit modules are view functions | `Button(h, { onPress })`, `Switch(h, …)`: no `key` |
| Stateful kit modules need a `key` when repeated | `NavigationLinks(h, { key: "desktop", … })`, `Field(h, { key: "email", … })` |
| Style with `.class("…")` strings and data attributes | state from kit attributes (`data-active`, `data-checked`, `data-starting-style`), never class toggles from the Model |
| Style kit parts once | wrap them in app view functions (`Shell.ts` pattern), then reuse |
| Services via Layers | `Component.provide(Service.layer)` on the component that needs it; `main.ts` provides platform Layers only |
| Toasts | `ToastProvider` in `Root.ts`; page component renders inside its `view` closure; `$.send(ToastProvider, { _tag: "RequestedAdd", toast: { id, title, description, type: "success" } })` |

## Step 4. Route each screen

Details, recipes and anti-patterns: [references/categories.md](references/categories.md).

| SaaS need | Kit modules / effect/ui | Gap filled by |
| --- | --- | --- |
| App shell | NavigationLinks, Drawer, Menu, Tooltip; `Route`, `BrowserRouter` | `Shell.ts` (`Nav`, `MobileNav`, `ToastList`) + `.app` grid |
| Tables | VirtualGrid (the grid), Menu/ContextMenu (row actions), Checkbox, Select (filters) | `templates/DataGrid.ts` over `VirtualGrid`; sort/filter state in the Model (`GridSort`, `nextSort`, `sortRows`); never `h.table` in a view |
| Forms | Form, Field, Fieldset, Input, NumberField, Select, Combobox, Checkbox(Group), RadioGroup, Switch, DatePicker, TimeField, OTPField, FileDrop; `Validation` | `.field`, `.input` classes |
| Dashboard / KPIs | Meter, Progress, Tabs, ToggleGroup; `Query` | `.kpi-group` markup; inline SVG charts via `h.el("svg")` |
| Empty / loading | Progress; `Query` `AsyncResult` | `.empty`, `.skeleton` |
| Feedback | ToastProvider (+ Toaster service, ToasterRelay for posts from services), AlertDialog, Tooltip | – |
| Auth | Form, Field, Input, OTPField; route guards | Effect HttpApi/RPC or an auth service |
| Settings | Tabs, Switch, Field, Select, AlertDialog; `UiAtom` for shared prefs | section layout |
| Pricing / landing | ToggleGroup, Accordion, NavigationMenu; `HtmlServer` SSR/prerender | owned markup |
| Onboarding | Progress, Tabs/ToggleGroup, Dialog | step state in the Model |

## Step 5. Make it premium (verified fixes)

| Symptom | Fix |
| --- | --- |
| Empty bordered box in the middle of the page | `ToastProvider` viewport is a top-layer popover: reset `margin`, `padding`, `border`, `background`, set `inset` (in `kit-parts.css`) |
| `$.send(ToastProvider, …)` does not compile | the sending component must render inside `ToastProvider`'s `view` closure (`Root.ts`) |
| Drawer/Dialog `onEmit` type error | handle every event: `RequestedOpen`, `RequestedClose`, `Settled` (+ `Snapped` for Drawer); return `undefined` to ignore |
| `drawer.portal(...)` children error | `portal` returns `undefined` while closed: call `?.children(...)` |
| Two `NavigationLinks` collide | give each a distinct `key` |
| VirtualGrid draws nothing or one row | its `viewport` needs a bounded height (`.dg-viewport` has `max-height`) and every column an exact width (`GridColumn.width`) |
| `.attr(name, null)` / `"block-size"` style keys fail typecheck | pass `undefined` to omit an attribute; style keys are camelCase (`blockSize`) |
| `View.Input<M, unknown>` in a helper breaks `Effect.runFork` in main.ts | type children as `View.Input<M>` (no requirements) |
| Kit examples use `bg-blue-500` etc. | replace with template classes or `--ds-*` vars; audit TOK-1 scans `.class("…")` strings |
| Menu button shows on desktop | keep `.mobile-only` as the last rule of `saas-base.css` |
| DevTools overlay missing | it mounts only in `vite dev`, not in `vite preview` or builds |

## Step 6. Done

- [ ] `npx tsc --noEmit` passes with `exactOptionalPropertyTypes`
- [ ] `vite build` passes
- [ ] In `vite dev`, the DevTools overlay shows Messages for each interaction (Export, open/close nav)
- [ ] Every list screen has loading, empty and error states from its `Query` result
- [ ] `saas-ui-audit` passes (serve with `node_modules/.bin/vite preview --port 3100 --strictPort`; grep-checks detect `effect-ui`)
