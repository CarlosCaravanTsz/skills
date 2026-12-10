---
name: saas-ui-kickoff
description: Use at the start of a SaaS web app, before building any UI: captures taste from 3–5 reference products (or the saas-premium preset, or a user-supplied design system) into a linted DESIGN.md at the repo root, picks one component library for the stack (ReUI, HeroUI, UI SDK or Effect UI), and asks the user to choose the ReUI <base>-<variant> style instead of assuming base-nova.
---

# SaaS UI kickoff

Output: `DESIGN.md` at the repo root (Google DESIGN.md format, lints with 0 errors), a generated theme CSS file, and the chosen library recorded in `DESIGN.md` → `## Components`.

Precedence for every later UI decision: `DESIGN.md` > library skill (`reui-saas`, `heroui-saas`, `ui-sdk-saas` or `effect-ui-saas`) > `saas-ui-audit` rules.

## Requirements

| Tool | Version | Check |
| --- | --- | --- |
| Node | ≥ 20 (tested 24.22.1) | `node -v` |
| `@google/design.md` CLI | 0.4.0 (via npx) | `npx -y @google/design.md@0.4.0 spec \| head -3` |
| Playwright + Chromium (path B and propose mode) | 1.65.2 | `npx playwright --version` inside the tools dir |

## Step 1. Pick the taste source

| Situation | Path |
| --- | --- |
| User gives 3–5 reference products or URLs | B. Measure references |
| No references, or user says "default", "premium", "like Linear/Attio/Vercel" | A. saas-premium preset |
| User brings a design system (Aura export, brand book, Figma tokens) | C. Override |

Ask once if unclear; default to A. When building a custom domain palette/typography system from scratch (Path B/C), `ui-ux-pro-max` can optionally assist with domain color/type pairings before linting `DESIGN.md`.

### A. saas-premium preset

1. `cp <this skill>/templates/DESIGN.saas-premium.md DESIGN.md`
2. Edit `name`, `description` and `## Overview` to the product. Keep tokens unless the user asks.
3. Evidence for each value: [references/saas-premium.md](references/saas-premium.md).

### B. Measure references

Follow [references/taste-capture.md](references/taste-capture.md). Done when every token in the template has a measured value or an explicit "chosen, not measured" note.

### C. Override from a user design system

Follow [references/override.md](references/override.md). The user's values replace preset tokens; never copy the source's prose, images or font files into the repo or this skill.

## Step 2. Lint DESIGN.md

```bash
npx -y @google/design.md@0.4.0 lint DESIGN.md
```

| Finding | Action |
| --- | --- |
| any `error` | fix, re-run |
| `contrast-ratio` warning | fix the color (darken text or change surface), re-run |
| `orphaned-tokens` warning | expected for page-level colors; leave |
| `token-like-ignored` on `motion` | expected: CLI 0.4.0 ignores `motion` in exports; keep the tokens (spec-valid) |

Done when `summary.errors` is 0 and no `contrast-ratio` warnings remain.

Token rules that the 0.4.0 exporter enforces:
- Colors flat, kebab-case: `background`, `dark-background`. Nested groups (`light: {…}`) lint fine but break `export --format css-tailwind`.
- Dimensions in `px`, `em` or `rem`; durations in `ms`.

## Step 3. Pick the library (one per project)

Pick by stack first, first matching row wins:

| Stack signal | Library | Skill |
| --- | --- | --- |
| Frontend is Effect (`effect` ≥ 4.2 in the web app, or the team wants Elm-style components + Effect end to end) | Effect UI | `effect-ui-saas` |
| Existing HeroUI code (`@heroui/*` in package.json) | HeroUI v3 | `heroui-saas` |
| Non-React framework (Vue/Nuxt, Svelte, Solid, Angular, web components) | UI SDK | `ui-sdk-saas` |
| React, but the user brings a fully custom design system and wants unstyled parts | UI SDK | `ui-sdk-saas` |
| React (default) | ReUI | `reui-saas` |

One library per project. Never mix ReUI and HeroUI: both define `--accent` with different meanings (shadcn: hover background, HeroUI: brand color). Never add a React library to an Effect UI app.

The only exception: a ReUI project may add these UI SDK parts, because ReUI has no equivalent: Token Input, Trigger Menu, Image Cropper, Waterfall. Style them with the project's shadcn variables; nothing else from UI SDK. Record them in DESIGN.md (template below). Rules: `reui-saas` → "UI SDK gap components".

React only, ReUI vs HeroUI when no stack row decided it:

| Signal | ReUI | HeroUI |
| --- | --- | --- |
| Existing shadcn/ui code or `components.json` | ✓ | |
| Need to own and edit component source (copied into repo) | ✓ | |
| Heavy data grids, Kanban, dashboards from ready blocks | ✓ | ✓ (Pro Data Grid, KPI) |
| Prefer npm package updates over owned source | | ✓ |
| React Aria accessibility primitives required | | ✓ |
| Native-like mobile web, HeroUI Native planned | | ✓ |
| Team already licensed only HeroUI Pro | | ✓ |
| No strong signal | ✓ | |

### Step 3b. Pick the ReUI style (`<base>-<variant>`) — never assume `base-nova`

When ReUI is chosen, **do not assume `base-nova`**. First check if `components.json` already exists in the repo with a valid `<base>-<variant>` style (if so, confirm with the user whether to keep it). Otherwise, present the options below with a concise recommendation matched to the product and `DESIGN.md`, and **ask the user to choose** before writing `DESIGN.md` or initializing shadcn.

1. **Primitive base (`<base>`):**

| Base | Underlying primitives | Pick when |
| --- | --- | --- |
| `base` | Base UI | Default for new apps; modern headless primitives (`render` prop), clean Tailwind v4 ergonomics |
| `radix` | Radix UI | Existing Radix/shadcn codebase, or team depends on Radix ecosystem (`asChild` pattern) |

2. **Visual variant (`<variant>`):**

| Variant | Look & density | Best fit / product examples |
| --- | --- | --- |
| `vega` | Clean, neutral, familiar shadcn feel | General-purpose B2B SaaS, Stripe/Vercel-style admin panels |
| `nova` | Reduced padding and margins; crisp control height | Dense daily work tools: Linear, Attio, CRMs, issue trackers |
| `mira` | Ultra-compact, built for high-signal screens | Trading desks, SRE/NOC consoles, heavy support queues, multi-pane ops |
| `lyra` | Boxy, sharp corners; made for mono fonts | Developer tools, CLI/infra dashboards, observability, Railway-like UIs |
| `maia` | Rounded corners with generous breathing room | Consumer-facing SaaS, booking/wellness platforms, client portals, creator tools |
| `luma` | Fluid, luminous, soft surfaces | Modern AI workspaces, collaborative docs, creative/design tools |
| `rhea` | Soft/luminous like Luma, tightened for density | AI copilots with sidebars, multi-view productivity suites, modern analytics |
| `sera` | Editorial and typographic character | Fashion/retail CRMs, publishing/CMS platforms, curated commerce, media workspaces |

Every pairing of `<base>` × `<variant>` is valid in the ReUI registry (`https://reui.io/r/{style}/{name}.json`); any style outside these lists 404s. Only fall back to `base-nova` if the user explicitly says "default" or "pick for me".

Record the choice as the first bullet of `## Components` in DESIGN.md:

```markdown
- **Library:** ReUI (shadcn registry, style `<base>-<variant>`). One library per project; do not add HeroUI.
```

Other choices, same position:

```markdown
- **Library:** HeroUI v3 (+ HeroUI Pro). One library per project; do not add shadcn/ReUI.
- **Library:** UI SDK (`@ui-sdk/react` + `@ui-sdk/core` <version>, unstyled; look from DESIGN.md via `--ds-*`). One library per project.
- **Library:** Effect UI (`effect/ui` + `effect/ui/kit`, effect <version>). One library per project; no React libraries.
```

ReUI project using the exception, as the second bullet:

```markdown
- **Gap components:** UI SDK Token Input, Trigger Menu (only these; styled with shadcn variables).
```

## Step 4. Generate the theme CSS

```bash
npx -y @google/design.md@0.4.0 export --format dtcg DESIGN.md > design-tokens.json
node <this skill>/scripts/design-to-theme.mjs design-tokens.json shadcn > app/design-theme.css   # ReUI
node <this skill>/scripts/design-to-theme.mjs design-tokens.json heroui > app/design-theme.css   # HeroUI
node <this skill>/scripts/design-to-theme.mjs design-tokens.json headless > src/design-theme.css # UI SDK, Effect UI
```

- `headless` writes library-neutral `--ds-*` variables (colors, radius, spacing, type sizes, fonts, `--ds-duration`), dark on `.dark` / `[data-theme="dark"]` / OS setting. The 0.4.0 exporter drops `lineHeight`; the headless templates fall back to sensible line heights.

- Do not import `export --format css-tailwind` output into a shadcn or HeroUI app: its `--color-primary`, `--color-accent`, `--radius-md` override the library's own mappings. Use it only for plain Tailwind v4 apps: `npx -y @google/design.md@0.4.0 export --format css-tailwind DESIGN.md > theme.css`.
- Wiring the file into the app is the library skill's step 1.

## Step 5. Propose key-view compositions (ReUI, HeroUI)

For each key view of the product (pipeline, calendar, movements…), render 2–3 genuinely different Pro options, show a contact sheet, record the pick in `DESIGN.md` → `## Composition`. Two entry points: a canonical archetype view (`<library skill>/references/archetypes.md`) or a free-text brief (view spec first). Flow, rules, commands: [references/propose.md](references/propose.md). Contact sheet: `scripts/contact-sheet.mjs`.

Optional **Composition Council** (recommended for ReUI Key Views, App Shell & New XPs): before installing candidates, run 1 read-only round with **Opus 5.5**, **Neon**, and **GPT 6.2 Sol** at **High** reasoning effort over the MCP-verified shortlist to grill trade-offs and pick the 2–3 strongest distinct finalists (playbook: `reui-saas` → `references/composition-council.md`).

Skip propose mode when the user says so, for UI SDK / Effect UI, and for views already in `## Composition`.

## Step 6. Hand off

Load the library skill and build: `reui-saas`, `heroui-saas`, `ui-sdk-saas` or `effect-ui-saas`. Key views follow `## Composition`. After each view, run `saas-ui-audit` (and optionally `impeccable critique` / `polish` on Key Views for final craft, keeping `DESIGN.md` precedence).

## Done checklist

- [ ] `DESIGN.md` at repo root, sections in spec order: Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Motion & Micro-interaction, Voice & Content Strategy, Components, Composition, Do's and Don'ts
- [ ] lint: 0 errors, 0 `contrast-ratio`
- [ ] `## Components` first bullet names exactly one library (plus the optional ReUI gap-components bullet)
- [ ] ReUI projects: `<base>-<variant>` style confirmed with the user in Step 3b (never assumed) and recorded in `## Components`
- [ ] `design-tokens.json` and the theme CSS (`app/design-theme.css` or `src/design-theme.css`) generated from the current DESIGN.md
- [ ] propose mode (ReUI/HeroUI): one `## Composition` row per proposed key view; `app/%5Foptions` and scratch components deleted
- [ ] no copied third-party prose, images or font files
