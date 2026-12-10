# Proactive modern SaaS & new XP catalog

ReUI ships 687 Pro blocks, 27 custom primitives, 1,265 free `c-*` examples and 24 Ultimate templates. Use this playbook to move projects beyond generic CRUD tables into **high-craft modern SaaS experiences (XPs)** that genuinely match the product's domain and user jobs.

Every block ID below was verified against `https://reui.io/llms-full.txt` on 2026-12-09. Always confirm live fit via MCP `search` / `get_thumbnail` before installing.

## Proactive proposal protocol

When asked to design, build, or extend a SaaS screen, module or app:

1. **Inspect the project first** — read existing routes, domain models/types, `DESIGN.md`, and the current shell so every proposal is grounded in real entities.
2. **Deliver the Core Composition first** — solve the user's immediate request cleanly with the best ReUI shell/block/primitive combination (or 2–3 distinct options for key views).
3. **Append 1–3 "High-Leverage XP Opportunities" (never more than 3)** — adjacent interactive surfaces from this catalog that turn the product from a basic admin panel into a category-leading SaaS.
4. **Never bloat or auto-build unasked screens** — present each XP concisely with the template below and wait for the user's green light before implementing extra views.

### Proposal format

```markdown
### Core composition — <Screen / Module>
- **Layout:** <shell + primary canvas + secondary inspector/sheet>
- **ReUI picks:** `@reui/<block-or-primitive>` (+ why it fits)
- **States & tokens:** loading skeleton, empty action, inline error; aligned to `DESIGN.md`

### Suggested new XPs for <Product> (pick any to explore)
1. **<XP name>** — *Unlocks:* <concrete user job from this repo's domain>. *ReUI foundation:* `@reui/<block>` (or free `@reui/<primitive>`). *Scope:* <new tab / side panel / route>.
2. **<XP name>** — …
```

---

## Domain triggers → modern SaaS XPs

### 1. Visual workflows, automation & pipeline canvases

- **Proactively propose when:** the product has rules, automations, triggers/actions, ETL/sync pipelines, multi-step AI chains, or KPI-to-initiative drivers.
- **Pro blocks (`Application / Flow`):**
  - `flow-1` — Automation workflow canvas (step cards with owner, duration, last run status)
  - `flow-2` — AI agent flow tree (auto layout, named branch paths, add-step on every connector)
  - `flow-3` — Data pipeline run canvas (dependency-ordered replay + human approval gate)
  - `flow-4` — Growth impact map (initiatives linked to north-star metric with correlation scores)
- **Compose into a SaaS workspace:** pair with a side inspector `sheet` for step config, `app-shell-11` (workbench shell with toggleable bottom log drawer), and `status-tracker` (`chart-39`) for run history.

### 2. Roadmaps, resource capacity & dispatch timelines

- **Proactively propose when:** entities have start/end dates, assignees/technicians, capacities, milestones, dependencies, or multi-day schedules.
- **Pro blocks (`Application / Gantt`):**
  - `gantt-1` — Project roadmap Gantt (resizable tree columns, split timeline panes, inline editing)
  - `gantt-2` — Day dispatch Gantt (technician rows + timed jobs on an hour grid)
  - `gantt-3` — Agent playbook Gantt (enforced stage dependencies, retry lanes, critical path)
  - `gantt-4` — Capacity-aware resource Gantt (booking cards, drag guardrails, full CRUD)
- **Free primitive path:** `@reui/gantt` + `c-gantt-1..8` (roadmap, capacity board, baseline tracking, dependencies & milestones, working days).
- **Compose into a SaaS workspace:** offer a segmented view switcher (`Button Group` / `Tabs`) toggling between **Grid** (`data-grid-grouping-1`), **Board** (`kanban-board-4`), and **Timeline** (`gantt-1`) over one shared store.

### 3. Collaborative docs, contracts & AI-assisted writing

- **Proactively propose when:** users draft specs, briefs, wikis, policies, proposals, clinical/legal notes, or contracts inside the product.
- **Pro blocks (`Application / Rich Text Editor`):**
  - `rich-text-editor-1` — Formatting toolbar, link bubble & task lists
  - `rich-text-editor-2` — Notion-style page editor with slash commands, mentions, tables & outline rail
  - `rich-text-editor-3` — Contract redline editor with suggesting mode & sticky review margin
  - `rich-text-editor-4` — Yjs collaborative editor with live cursors, presence, offline merge & comments
  - `rich-text-editor-5` — AI document assistant with streamed suggestions, step trace & review dock
- **High-leverage companions:** `@reui/signature-pad` (e-sign / approval capture with PNG/SVG/JSON export), `@reui/scrollspy` (long-doc outline), `ai-chat-2` (docked draft assistant).

### 4. Interactive whiteboards & visual planning canvases

- **Proactively propose when:** teams run design reviews, retros, architecture sketches, or capacity-constrained sprint planning in-app.
- **Pro blocks (`Application / Whiteboard`):**
  - `whiteboard-1` — Excalidraw whiteboard themed to shadcn tokens (frames, presence, templates, versions)
  - `whiteboard-2` — Sprint planning board with capacity lanes, presence, follow mode & decision log
- **Shell match:** `app-shell-35` (whiteboard shell with fixed icon rail, centered board tabs and live avatars).

### 5. AI copilots, AgentOps & LLM control planes

- **Proactively propose when:** the product embeds AI assistants, runs autonomous workflows/tools, tracks token spend, or manages prompts/models.
- **Pro blocks (`AI & Agents`, `Solutions / Agents`, `Solutions / AI Ops`):**
  - **Embedded & full-page chat:** `ai-chat-1` (full copilot shell), `ai-chat-2` (docked doc assistant), `ai-chat-4` (quote-reply sidebar), `ai-chat-9` (branching thread + artifacts), `ai-chat-10` (structured card/table answers), `ai-chat-13` (corner launcher).
  - **Agent observability & human-in-the-loop:** `solution-agents-1` (ops dashboard), `solution-agents-2` (grouped run queue), `solution-agents-3` (inline step trace + settings), `solution-agents-4` (tool access matrix), `solution-agents-5` (risk-tiered approval inbox), `solution-agents-6` (playbook wizard), `solution-agents-7` (failed-run triage + retry ladder), `solution-agents-8` (eval pass-rate report), `solution-agents-9` (agent memory manager), `agent-activity-1..5` (approval console, live log feed, research timeline, MCP call attribution table, run outcome report).
  - **Model ops, prompts & token economics:** `solution-ai-ops-1` (provider failover dashboard), `solution-ai-ops-2` (priority/fallback routing), `solution-ai-ops-3` & `4` (prompt registry + prompt editor with evals), `solution-ai-ops-6` (AI feature flags), `solution-ai-ops-7` (safety policy wizard), `solution-ai-ops-8` & `9` (token spend ledger + cost dashboard), `ai-usage-1` (interactive token ruler & spend planner), `ai-usage-2` (spend fan-out map by model/team/agent/key).
- **Free primitive & example path:** `@reui/code-block` (Shiki streaming + diffs + folding), `c-trace-*` (22 agent step/tool trace examples), `c-bubble-*`, `c-message-*`, `c-message-scroller-*`, `c-marker-*`, `c-attachment-*`.
- **Shell matches:** `app-shell-10` (AI Agents), `app-shell-17` (AI chat + model picker), `app-shell-18` (task workspace + toggleable AI panel), `app-shell-21` (resizable thread sidebar).

### 6. DevOps, SRE & platform observability consoles

- **Proactively propose when:** the product runs background jobs, webhooks, deployments, APIs, security rules, or data sync connectors.
- **Pro blocks (`Solutions / Dev Ops`, `Charts / Status Tracker`, `Charts / Radial`):**
  - `solution-dev-ops-1` — Cron jobs console (run-history bars, cron editor, job detail sheet)
  - `solution-dev-ops-2` — Infrastructure audit log (outcome volume chart, saved views, diff sheet)
  - `solution-dev-ops-3` — Deployments console (promotion lanes, live canary rollout, release sheet)
  - `solution-dev-ops-4` — Edge firewall console (ordered rules, IP lists, traffic log)
  - `solution-dev-ops-5` — SLO console (error-budget burn-down, burn-rate alerts, objective sheet)
  - `solution-dev-ops-6` — Data connections settings (linked datasets, masked preview, sync activity)
  - Focused widgets: `chart-34` (cron capsule strips), `chart-37` (canary latency + rollback), `chart-38` (6-stage release lanes), `chart-7`/`8` (SLO radial rings), `chart-50` (error-budget runway slope).
- **Shell matches:** `app-shell-7` (org/app/env switcher + status), `app-shell-11` (ops workbench), `app-shell-26` (security console), `app-shell-36` (observability shell with pinned pages).

### 7. Decision-grade analytics & spreadsheet-class data grids

- **Proactively propose when:** users analyze conversion leaks, P&L flows, channel rank shifts, large operational datasets (10k+ rows), or bulk-edit plans/catalogs/budgets.
- **Pro blocks (`Charts` & `Data Grid`):**
  - **High-signal charts:** `chart-48` (P&L Sankey), `chart-49` (trial conversion Sankey), `chart-53` (sales funnel Sankey with leaks), `chart-51` (channel retention slope re-ranking), `chart-20` (sales vs goal), `chart-21` (cashflow waterfall/composed), `chart-36` (operating margin forecast), `chart-56` (dotted world revenue map).
  - **Next-level grids (beyond basic tables):**
    - *Spreadsheet inline editing:* `data-grid-editing-2` (inventory + dirty-state save), `data-grid-editing-4` (pricing plan editor), `data-grid-editing-5` (cell-range editing + undo), `data-grid-editing-6` (inline filter row + summary footer).
    - *Grouped & hierarchical trees:* `data-grid-grouping-1` (stage-grouped roadmap), `data-grid-grouping-2` (region revenue + ARR subtotals), `data-grid-grouping-4` (BOM tree grid with rolled-up cost), `data-grid-grouping-5` (org hierarchy cascading selection).
    - *Dynamic columns & scale:* `data-grid-columns-1` (permissions matrix), `data-grid-columns-5` (drill-down cascader adding live columns), `data-grid-drag-drop-1` (rankable backlog), `data-grid-virtualization-1`/`2` (infinite-scroll massive datasets).

### 8. Spatial ops, fleet dispatch, workspace drive & 3D digital twins

- **Proactively propose when:** the product tracks vehicles/routes/locations, manages team files/assets, plans multi-day itineraries, or models physical venues/equipment.
- **Pro blocks (`Solutions / Map`, `Files`, `Travel`, `Digital Twin`):**
  - `solution-map-1` — Fleet dispatch map (live routes, vehicle detail panel, stop reassignment, fleet list)
  - `solution-files-1` — Team drive explorer (folder tree rail + switchable list/grid views, sharing, restore)
  - `solution-travel-1` & `2` — Operator order home + day-tabbed itinerary builder with timing & margin checks
  - `solution-digital-twin-1` & `2` — Interactive 3D React Three Fiber scenes synced with 2D plans (venue seating picker, live race/telemetry circuit)
- **Free primitive path:** `@reui/tree`, `@reui/file-type`, `@reui/file-upload`, `@reui/cascader`, `c-resizable-*`, `data-grid-drag-drop-4` (shared drive tree grid).

### 9. Power-user micro-XPs (fast wins for *any* SaaS)

Propose these selectively when they eliminate repetitive friction:

| Friction in the product | Micro-XP to propose | ReUI foundation |
| --- | --- | --- |
| Slow cross-section navigation or quick record jump | Global `Cmd+K` command palette | `c-command-*` + `c-kbd-*` (or `app-shell-2` / `app-shell-12`) |
| Complex multi-field table queries | Stepped boolean filter builder | `@reui/filters` (`c-filters-1..12`) |
| Deep nested taxonomy / category selection | Drill-down cascader with breadcrumbs | `@reui/cascader` (`c-cascader-1..21`) |
| Period / comparison range switching | Universal date-period selector | `@reui/date-selector` (`c-date-selector-1..4`) |
| Guided intake, onboarding surveys or qualification | Multi-step questionnaire / wizard | `c-questionnaire-1..7` + `@reui/stepper` |
| Viewing API payloads, webhooks, SQL or diffs | Syntax-highlighted diff/streaming code block | `@reui/code-block` (`c-code-block-1..27`) |
| Split-pane triage / master-detail workspaces | Resizable panes or context sheets | `c-resizable-1..10` + `sheet-1..24` (Pro) |
| Approving deliveries, contracts or waivers | Touch/stylus signature capture | `@reui/signature-pad` (`c-signature-pad-1..12`) |
| Theme / brand / label customization | Full OKLCH/HEX color picker + emoji picker | `@reui/color-picker`, `@reui/emoji-picker` |

---

## Full-page templates as architectural blueprints (24 Ultimate templates)

ReUI's 24 full-page templates (`https://reui.io/templates`) are **Ultimate downloads, not `shadcn add` items**. Even without downloading a template, use them as **whole-product composition blueprints** — each demonstrates how ReUI pairs an app shell, navigation rhythm, and multiple solution blocks into one cohesive SaaS vertical:

| Product vertical | ReUI template blueprint | Equivalent composable `@reui/*` blocks |
| --- | --- | --- |
| AgentOps / AI platform | `Flux Agentops`, `Echo Chat` | `app-shell-10`/`17` + `solution-agents-1..9` + `solution-ai-ops-1..9` + `ai-chat-*` + `ai-usage-*` |
| Sales CRM | `Verve Crm` | `app-shell-1`/`2` + `solution-crm-1..9` + `data-grid-base-2`/`3` |
| Product & growth analytics | `Signal Analytics` | `app-shell-36` + `solution-analytics-1..9` + `chart-49`/`51`/`53` |
| Observability & DevOps | `Strata Observability`, `Lucent Devops` | `app-shell-36`/`7`/`11` + `solution-dev-ops-1..6` + `chart-34`/`37`/`38`/`50` |
| Finance & billing ops | `Margin Finance` | `app-shell-34` + `solution-billing-1..10` + `chart-21`/`36`/`48` + `data-grid-expansion-2` |
| Project, tasks & whiteboard | `Tempo Tasks`, `Flowly App`, `Mesh Whiteboard` | `app-shell-18`/`35` + `kanban-board-1`/`4` + `gantt-1` + `flow-1` + `whiteboard-1`/`2` |
| Team drive & files | `Filespace Drive`, `Filebox Drive` | `app-shell-1` + `solution-files-1` + `data-grid-drag-drop-4` + `@reui/file-type` |
| Fleet & physical ops | `Robot Fleet`, `Golf Robot Fleet` | `app-shell-25`/`32`/`33` + `solution-map-1` + `gantt-2` + `dashboard-6` |
| Clinics, bookings & HR | `Miro Clinic`, `Cohort Hr`, `Roster Hr` | `app-shell-5`/`19` + `solution-bookings-1..4` + `event-calendar-1..5` + `gantt-4` |
| Support & helpdesk | `Pulse Helpdesk`, `Atlas Admin` | `app-shell-4`/`20` + `data-grid-base-5` + `kanban-board-6` + `solution-users-1..8` |
| Commerce & retail | `Manifest Commerce`, `Merchant Retail`, `Surge Commerce` | `solution-inventory-1..11` + `product-grid-*` + `checkout-*` + `dashboard-7` |
| Launch & waitlist | `Limelight Landing`, `Overture Waitlist` | `hero-*` + `how-it-works-*` + `compare-*` + `pricing-*` + `cta-*` + `faq-*` |
