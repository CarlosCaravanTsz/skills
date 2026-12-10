---
name: reui-saas
description: Use when building or evolving SaaS interfaces in a project whose DESIGN.md picks ReUI; combines the live ReUI MCP server (compose_page, search, get_thumbnail, get_component, validate_usage) and @reui registry with proactive composition of modern SaaS screens and domain-matched new interactive XPs (workflows, Gantt, collaborative editors, AI/AgentOps, DevOps consoles, maps, advanced data grids), adapted to DESIGN.md tokens.
---

# ReUI for SaaS screens & proactive XP composition

Precondition: `DESIGN.md` exists and its `## Components` names ReUI (run `saas-ui-kickoff` first). If it names HeroUI, UI SDK or Effect UI, stop and use `heroui-saas`, `ui-sdk-saas` or `effect-ui-saas`.

Precedence: `DESIGN.md` > this skill > official ReUI agent skill > `saas-ui-audit`. When a ReUI block's styling disagrees with `DESIGN.md`, adapt the block.

## How ReUI works (registry, MCP, tiers & styles)

ReUI is an agent-ready `shadcn/ui` registry (27 custom primitives, 1,265 free `c-*` component examples, 687 Pro blocks across 7 groups, 667 Ultimate icons in 4 styles, and 24 Ultimate full-page templates) paired with a live Streamable HTTP MCP server (`https://mcp.reui.io`).

| Rule | Detail |
| --- | --- |
| `@reui` is a registry namespace, **not** an npm scope | Never run `npm i @reui/...` (hits an unrelated npm publisher). Always install ReUI items with `npx shadcn@latest add @reui/<name>`. |
| Stock shadcn vs ReUI | Stock shadcn primitives (`button`, `dialog`, `field`, `input`, `tabs`, `sonner`, `alert-dialog`, `sheet`) install by **bare name** (`npx shadcn@latest add button`). ReUI primitives, `c-*` examples, Pro blocks and icons use `@reui/<name>`. |
| Templates are downloads | The 24 full-page templates (`reui.io/templates`) are Ultimate downloads, **not** `shadcn add` items. Use them as architectural/flow blueprints and compose equivalent screens from `@reui/*` blocks (see [references/xp-catalog.md](references/xp-catalog.md)). |
| `cn` utility package | Newer ReUI items import `import { cn } from "cn"` (auto-added to `package.json` by `shadcn add`). Keep that import; do not rewrite it back to `@/lib/utils`. |
| Style `<base>-<variant>` | `{style}` in `components.json` must pair `<base>` (`base` = Base UI, `radix` = Radix UI) with `<variant>`: `vega` (clean/neutral), `nova` (reduced padding), `mira` (compact ops), `lyra` (boxy/mono technical), `maia` (rounded/generous), `luma` (fluid/soft), `rhea` (compact luma), `sera` (editorial/typographic). Invalid styles 404. Read the confirmed style from `DESIGN.md` → `## Components` (chosen with the user in `saas-ui-kickoff` Step 3b) or existing `components.json`; never assume `base-nova`. |
| Plans & visibility | **Free** (ReUI account): all 27 primitives + 1,265 `c-*` examples + MCP (daily allowance). **Pro** (`REUI_LICENSE_KEY`): + 687 blocks. **Ultimate**: + 667 icons (`search_icons`) + 24 templates. On lower plans, MCP marks premium hits `locked`/`unlock` instead of hiding them — fall back cleanly to free primitives + `c-*` examples when Pro is unavailable. |

## Requirements

| Item | Value |
| --- | --- |
| Stack | React 19, Tailwind CSS v4, shadcn CLI 4.x, confirmed `<base>-<variant>` style from `DESIGN.md` / `components.json` |
| ReUI MCP (recommended) | `https://mcp.reui.io` (Fleet asset `mcp/engineering/reui/reui` 1.1.0). Browser OAuth, personal token (`REUI_MCP_TOKEN`), or `REUI_LICENSE_KEY` Bearer. |
| Registry auth (Pro/Ultimate) | `REUI_LICENSE_KEY` in process env or local `.env.local`. Never write its value into tracked files, logs or chat. |
| Official ReUI skill (optional companion) | `curl -fsSL https://mcp.reui.io/install \| node -` (or pull on demand via MCP `get_agent_skill`). MCP is the live hands; `reui-saas` is the SaaS design & proactive XP brain. |
| New project scaffold | `npx shadcn@latest init -t next -n <app> --no-monorepo` (set the confirmed `<base>-<variant>` style in `components.json`) |

## Step 1. Registry, MCP & license (once)

1. Configure `@reui` in `components.json` (the authenticated form serves free items too):

```json
"registries": {
  "@reui": {
    "url": "https://reui.io/r/{style}/{name}.json",
    "headers": { "Authorization": "Bearer ${REUI_LICENSE_KEY}" }
  }
}
```

2. Provide `REUI_LICENSE_KEY` without exposing it (`shadcn` expands `${REUI_LICENSE_KEY}` from process env or `.env.local` in the current working directory, not parent folders):

| Where | How |
| --- | --- |
| Local dev | Put `REUI_LICENSE_KEY` in `.env.local`; confirm `.env*` is in `.gitignore` |
| CI / agent box / renamed secret | Pass per command: `REUI_LICENSE_KEY="$<SECRET_VAR>" npx shadcn@latest add @reui/<item> -y` |

3. Verify without printing secrets:
   - Registry: `[ -n "$REUI_LICENSE_KEY" ] && echo set`, then `npx shadcn@latest view @reui/app-shell-1 > /dev/null && echo pro-ok`. (401/403 or "requires the following" means the key is missing in this directory.)
   - MCP: if the `reui` MCP server is connected, call `get_project_context` or `list_block_groups`. If it returns `invalid_grant` / dead OAuth, ask the user to reconnect; if a personal token returns 401, it expired and must be replaced.
   - No MCP available? Every ReUI doc, component, block category and block page serves a markdown twin at `<url>.md` (plus `https://reui.io/llms.txt`). Full MCP + fallback playbook: [references/mcp-workflow.md](references/mcp-workflow.md).

## Step 2. Theme from DESIGN.md (once)

1. Generate: `node <saas-ui-kickoff>/scripts/design-to-theme.mjs design-tokens.json shadcn > app/design-theme.css`.
2. In `app/globals.css`: remove the scaffold's `:root { … }` and `.dark { … }` blocks; add `@import "./design-theme.css";` after `@import "shadcn/tailwind.css";`. Keep `@theme inline`.
3. Fonts: load `DESIGN.md`'s sans as `--font-sans` and mono as `--font-mono` (Next: `next/font/google`). Remove unused scaffold fonts.
4. Check: `rg -c ':root:root' app/design-theme.css` prints `2`.

`shadcn add` appends ReUI extended semantic tokens (`--success`, `--warning`, `--info`, `--invert` and `*-foreground`) to `globals.css`. Leave them: `design-theme.css` uses `:root:root` / `:root:root.dark`, which outrank them. Always regenerate after `DESIGN.md` edits; never hand-edit `design-theme.css`.

## Step 3. Proactive composition & MCP-first build loop

Do not default to a generic CRUD table and four KPI cards. ReUI's catalog covers complete modern SaaS workspaces, domain solutions and interactive canvases — use MCP to **plan, visually shortlist, and proactively elevate the product's UX** before installing code.

### When to reach for ReUI vs plain shadcn

| Need | Reach for |
| --- | --- |
| Full page or workspace section (shell, dashboard, billing, auth, settings, CRM, DevOps, AI Ops, bookings, inventory) | MCP `compose_page` first → best Pro **block** (or closest free `c-*` **examples** on a free plan) |
| Data table with sort / filter / paginate / inline edit / grouping / virtualization | ReUI **`data-grid`** primitive or `data-grid-*` Pro block (never hand-roll `<table>`) |
| Visual workflow, roadmap, calendar, board, rich doc, whiteboard, map, drive | Matching ReUI Pro block (`flow`, `gantt`, `event-calendar`, `kanban-board`, `rich-text-editor`, `whiteboard`, `solution-map-1`, `solution-files-1`) or ReUI primitive |
| Specialized interactive input/display (filter builder, cascader, date/time selector, code diff, timeline, tree, stepper, sortable, signature pad, file upload, number scrub, color/emoji picker) | Matching ReUI **primitive** (27 custom primitives — see [references/categories.md](references/categories.md)) |
| Single generic control already in shadcn (`Button`, `Dialog`, `Select`, `Input`, `Tabs`, `Sheet`) | Plain **shadcn** by bare name |
| MCP `search` flags `weakMatch` | **Stop forcing a block.** Compose the screen from ReUI primitives + stock shadcn instead of shoe-horning a poor match. |

### The 6-step workflow

1. **Diagnose & plan (before code):** Read the project's routes, data model/types, `DESIGN.md` (`## Composition`, voice, density) and existing app shell. Write a concise UI plan: layout regions top-to-bottom, primary user jobs, density, loading/empty/error states, and motion.
2. **Discover & visually compare (zero-install shortlist):**
   - With MCP: call `compose_page` (whole screen) or `search` / `list_block_groups` / `list_block_categories` to discover real items across all 7 block groups (`Application`, `Data Grid`, `Charts`, `Solutions`, `AI & Agents`, `eCommerce`, `Marketing`) and 27 primitives.
   - Call **`get_thumbnail`** on up to 4 top candidates to compare layout structure, density and hierarchy by eye *before* installing anything.
   - For key views not yet recorded in `DESIGN.md` → `## Composition`, pick 2–3 genuinely distinct UX approaches from [references/archetypes.md](references/archetypes.md) (or custom brief) and run `saas-ui-kickoff` → `references/propose.md` when the user wants live rendered contact sheets.
3. **Proactively propose modern SaaS composition + new XPs (with optional Composition Council):**
   - **Optional Composition Council (recommended for App Shell, Key Views & New XPs):** before presenting options on high-leverage screens, run 1 read-only adversarial round with **Opus 5.5** (Pragmatic Core Architect), **Neon** (Proactive XP Frontier Designer), and **GPT 6.2 Sol** (Adversarial Critic & `DESIGN.md` Judge) at **High** reasoning effort, fed with the MCP-verified shortlist + thumbnails from Step 2 (never from memory). Full roster, prompts & synthesis rules: [references/composition-council.md](references/composition-council.md).
   - **Always present two concise blocks when proposing a new screen, module or redesign:**
     1. *Core screen composition*: recommended layout + exact `@reui/*` blocks/primitives (and 2–3 options if it is a key view), why it fits the user's jobs, and how it nests inside the existing app shell.
     2. *Suggested high-leverage XPs for this project (1–3 max)*: proactively spot adjacent interactive experiences that the project's domain and data model unlock using ReUI's deeper catalog — e.g. a node workflow canvas (`flow-*`), resource/dispatch Gantt (`gantt-*`), collaborative or AI-assisted document editor (`rich-text-editor-*`), SLO/canary ops console (`solution-dev-ops-*`), human-in-the-loop agent approval inbox (`solution-agents-5`), Sankey/Slope decision charts (`chart-48..53`), live dispatch map (`solution-map-1`), command palette (`command`), or inline spreadsheet grid (`data-grid-editing-*`). Full domain trigger map & proposal template: [references/xp-catalog.md](references/xp-catalog.md).
   - **Craft guardrail:** Every suggested XP must solve a real job in *this* project — never gimmicks or bloat. Wait for user confirmation before building extra screens beyond the current request.
4. **Install safely:**
   - Call `get_install_command` (validates exact registry slug) or run `npx shadcn@latest add @reui/<item> -y` (never `-o`, so edited `components/ui/*` survive).
   - Install **one Pro block per command**; preview with `get_block` or `npx shadcn@latest view @reui/<item> | head -c 2000`. Never paste Pro source into docs, issues or skills.
   - Follow post-install CLI notes (e.g. wrap root in `TooltipProvider`).
5. **Read real API & adapt by reuse:**
   - Call `get_component` (batched) for every ReUI component used and `get_examples` for working patterns — never guess props from memory.
   - Import the block from `components/blocks/<item>/`, replace `data.tsx` sample data with the product's real types/queries, and preserve the block's proven layout structure. One block family per screen; never combine two shells' or dashboards' chrome.
   - Call **`validate_usage`** to verify planned components and props before finalizing code.
6. **Adapt to `DESIGN.md` & audit:** Run Step 4 checks, MCP `get_audit_checklist`, and `saas-ui-audit`.

Note: If the agent surface exposes ReUI MCP slash prompts (`build`, `add`, `fix`, `improve`), they follow this same loop — keep `DESIGN.md` precedence and proactive XP checks active alongside them.

### Standard SaaS routing (fast defaults when not proposing key views)

Full token mapping, alternatives, all 27 primitives and anti-patterns: [references/categories.md](references/categories.md).

| SaaS need | Default pick | High-leverage alternatives (inspect via MCP `search` / `get_thumbnail`) | Install |
| --- | --- | --- | --- |
| App shell / navigation | `app-shell-1` (Pro) | 36 shells: `app-shell-2` (Cmd+K), `app-shell-7` (org/env switcher), `app-shell-10`/`17`/`18` (AI/task), `app-shell-11` (ops workbench), `app-shell-36` (observability), `c-sidebar-2` (free) | `npx shadcn@latest add @reui/app-shell-1 -y` |
| Data table / ledger | `@reui/data-grid` (free) | 70 grid blocks across Base, Advanced, Columns, Drag & Drop, Editing, Expansion, Filtering, Grouping, Virtualization | `npx shadcn@latest add @reui/data-grid -y` |
| Forms & validation | stock `field` + `input` | `c-field-7` (free), `form-1`…`12` (Pro), `wizard-1`…`7` (Pro) | `npx shadcn@latest add field input -y` |
| Dashboard / KPIs / charts | `dashboard-1` (Pro) | `dashboard-1`…`8`, `stats-1`…`17`, 54 chart blocks (Sankey, Slope, Composed, Radial, Sparkline, Status Tracker), stock `chart` | `npx shadcn@latest add @reui/dashboard-1 -y` |
| Empty & loading | `c-empty-1` + `skeleton` | `c-empty-2`, `c-skeleton-5`, `empty-state-1`…`14` (Pro) | `npx shadcn@latest add @reui/c-empty-1 skeleton -y` |
| Feedback & overlays | stock `sonner` + `alert-dialog` | stock `dialog`, `sheet-1`…`24` (Pro), `dialog-1`…`15` (Pro) | `npx shadcn@latest add sonner alert-dialog -y` |
| Auth | `auth-4` (Pro) | `auth-1`…`20` (Pro) | `npx shadcn@latest add @reui/auth-4 -y` |
| Settings & governance | `settings-7` (Pro) | `settings-1`…`16` (Pro), `solution-users-1`…`8` (Pro), `solution-billing-1`…`10` (Pro) | `npx shadcn@latest add @reui/settings-7 -y` |
| Pricing & marketing | `pricing-2` + `hero-*` (Pro) | `pricing-1`…`8`, `hero-1`…`16`, `compare-1`…`3`, `how-it-works-1`…`5`, `cta-1`…`17`, `faq-1`…`6` | `npx shadcn@latest add @reui/pricing-2 -y` |
| Onboarding & intake | `onboarding-2` (Pro) | `onboarding-1`…`9`, `@reui/stepper` (free), `c-questionnaire-*` (free) | `npx shadcn@latest add @reui/onboarding-2 -y` |

### UI SDK gap components (the only exception to one library)

ReUI has no equivalent for these four. Add them only when a screen truly needs one, and record them in `DESIGN.md` `## Components` → `**Gap components:**`.

| Need | UI SDK part | Entry |
| --- | --- | --- |
| Prompt box mixing text and tokens (files, people, tags) | Token Input | `@ui-sdk/react/token-input` |
| `@`, `/`, `#` suggestions at the caret | Trigger Menu | `@ui-sdk/react/trigger-menu` |
| Crop an uploaded image | Image Cropper | `@ui-sdk/react/image-cropper` |
| Request/trace timings on a time axis | Waterfall | `@ui-sdk/react/waterfall` |

- Not gaps: Number Field, Rating, Timeline, Color Picker, File Upload, Combobox, Command, Tree, Stepper, Cascader, Code Block, Gantt, Event Calendar, Filters, Signature Pad, Emoji Picker, Time Picker. Use ReUI's.
- Install `npm i -E @ui-sdk/react@<ver> @ui-sdk/core@<ver>`; place `@import "@ui-sdk/core/layer.css";` above `@import "tailwindcss"`.
- Style with shadcn tokens (`bg-popover text-popover-foreground border rounded-md data-highlighted:bg-accent`). Never import `@ui-sdk/core/web.css`. Recipe: `ui-sdk-saas` → `references/categories.md`.

## Step 4. Adapt the block to DESIGN.md

Known fixes after installing Pro blocks:

| Symptom | Fix |
| --- | --- |
| `next build`: "Attempted to call useSidebar() from the server" | Add `"use client"` as line 1 of the block's entry component (e.g. `app-shell.tsx`) |
| Block calls `toast()` but nothing shows | `npx shadcn@latest add sonner` and mount `<Toaster />` once in the root layout |
| App shell renders placeholder boxes | Give the shell a `children` prop; replace the placeholder grid with `{children}` |
| Duplicate breadcrumbs or titles (shell header + page block navbar) | Keep the shell breadcrumb; replace the block's breadcrumb with a page heading hidden below `sm` |
| `import { cn } from "cn"` flagged by an older template or lint assumption | Keep it — `cn` is a real dependency added by shadcn CLI (Sep 2026 release) |

Token & craft alignment checks:

| Check | Command or rule |
| --- | --- |
| No raw palette colors | `rg -n '\b(bg\|text\|border\|ring\|fill\|stroke)-(red\|orange\|amber\|yellow\|lime\|green\|emerald\|teal\|cyan\|sky\|blue\|indigo\|violet\|purple\|fuchsia\|pink\|rose\|slate\|gray\|zinc\|neutral\|stone)-[0-9]{2,3}\b' components/blocks app` → replace with semantic tokens (`bg-primary`, `text-muted-foreground`, `bg-success/10 text-success`) |
| Radius from tokens | `rg -n 'rounded-\[' components/blocks app` → use `rounded-md`/`rounded-lg` |
| Motion 150–250ms | `rg -n 'duration-(500\|700\|1000)\|transition-all' components/blocks app` → `duration-150`/`duration-200`, `transition-colors` |
| One accent use per view | Only `ring`, selected nav, links or one chart series use `accent`/`info` |
| One primary button per view | Blocks ship several filled buttons; keep the primary action, set the rest to `variant="outline"` |
| Status text | Use `text-success-foreground`, `text-warning-foreground`, `text-info-foreground`, `text-destructive-foreground`; never `text-emerald-500` etc. |
| Decoration | Remove glossy/gradient icon chips, colored icon tiles and page-load entrance animations; use neutral `bg-muted border` chips |
| Copy | Rewrite block Title Case to sentence case, verb + object buttons, and real product terminology (`DESIGN.md` Voice) |
| Sample data | Replace demo brands, workspace names and emails (`rg -n 'reui\.io\|ReUI\|Keenthemes' components/blocks`) with realistic domain data; no lorem ipsum |

## Step 5. Done

- [ ] `validate_usage` (when MCP is connected) reports no invented components or props
- [ ] `npm run typecheck` and `npm run lint` pass. Add `"components/ui/**"`, `"components/reui/**"`, `"hooks/use-mobile.ts"` to `globalIgnores` in `eslint.config.mjs` if strict React 19 / Next 16 hooks rules fail on installed primitives; fix your own code under `components/blocks/` and `app/`
- [ ] `npm run build` passes
- [ ] Every screen implements loading, empty, no-results and error states (see `references/categories.md` "States")
- [ ] ReUI `get_audit_checklist` (when MCP is connected) and `saas-ui-audit` pass
- [ ] Optional (Key Views): run `impeccable` (`critique` / `polish`) for final visual craft while preserving `DESIGN.md` precedence (see [references/composition-council.md](references/composition-council.md))
