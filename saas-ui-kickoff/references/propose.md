# Propose mode: pick key-view compositions from rendered options

Run after Step 4 (DESIGN.md linted, library chosen, theme wired) and before building a key view. Output: one row per key view in `DESIGN.md` → `## Composition`.

Libraries: ReUI and HeroUI (Pro). Options per archetype view: `<library skill>/references/archetypes.md`. UI SDK and Effect UI have no Pro catalog: skip propose mode there.

## Rules

| Rule | Value |
| --- | --- |
| Scope | key views only (the screens users live in). Basics (buttons, inputs, badges, toasts) keep the library skill's single winner |
| Frequency | once per project per key view. A view already in `## Composition` is not re-proposed unless the user asks |
| Options | 2 or 3 per view, never more. One marked recommended with a one-line why |
| Distinct | each option differs in primary layout or interaction (board vs grid vs list; inline expand vs side panel vs timeline). Same layout with other colors or density = one option |
| Data | realistic domain data. Swap the source's sample data when the domain differs (time box 20 min per option); if over budget, render as shipped, say so on the sheet label |
| Time budget | 30–45 min per view: install 5, render 15–25, shoot + sheet 5, present 5. A brief adds 10 for the spec |
| Scratch | scratch routes and scratch components are never committed; delete them in step 9 |
| Audit | option renders are exempt from `saas-ui-audit` (blocks ship palette colors and gradients); after the pick, adapt the chosen source (library skill "Adapt" step), then audit |
| Secrets | Pro tokens stay in env vars; never print them; never copy Pro source into skills or docs |

## Archetypes → key views

| Archetype | Key views |
| --- | --- |
| CRM | pipeline, contact list, contact/deal record, activity log |
| Scheduling / booking | week calendar, booking flow, availability / resources, appointment detail |
| E-commerce / POS | catalog / product admin, order detail, checkout / register, inventory |
| Analytics | overview dashboard, metric deep dive, funnel / cohort, event explorer |
| Fintech / banking | account movements, balances overview, payment / transfer flow, invoices |
| Internal tool / ops | work queue, record detail / edit, approvals, audit log |
| AI / chat | chat thread, assistant panel, agent run / trace, welcome / composer |

## Steps

1. **Pick views.** Match the product to an archetype (or two). List its key views; the user confirms which to propose (default: the first two). Anything outside the list goes through the custom brief.
2. **Get options.**
   - Canonical view: copy the 2–3 options from `<library skill>/references/archetypes.md` (and for ReUI, shortlist via MCP `search` + `get_thumbnail` first).
   - Custom brief: write the view spec below, confirm it with the user, then propose 2–3 UX approaches as a table (approach, how it serves each job, trade-off) and map each approach to the closest Pro source to render. ReUI may fill interaction gaps with the UI SDK gap parts only (Token Input, Trigger Menu, Image Cropper, Waterfall). HeroUI has no exception: compose from HeroUI OSS + Pro components.
   - **Optional Composition Council (ReUI Key Views & New XPs):** before installing blocks in Step 4, run 1 read-only adversarial round with **Opus 5.5** (Pragmatic Core Architect), **Neon** (Proactive XP Frontier Designer), and **GPT 6.2 Sol** (Adversarial Critic & `DESIGN.md` Judge) at **High** reasoning effort over the MCP-verified shortlist + thumbnails to lock in the 2–3 genuinely distinct finalists and vet 1–3 New XP proposals. Full protocol: `reui-saas` → `references/composition-council.md`.
3. **Check distinctness.** ReUI: read `## Differentiation` and `### When to use` in `https://reui.io/blocks/<category>/<id>.md` (also printed by `shadcn add`). Drop any option that only restyles another.
4. **Install.** ReUI: one block per command, in the background, then confirm the folder exists:
   ```bash
   npx shadcn@latest add @reui/<id> -y > /tmp/reui-<id>.log 2>&1 &   # REUI_LICENSE_KEY set in env (reui-saas step 1)
   ls components/blocks/<id>   # exists when done
   ```
   HeroUI: Pro components ship in `@heroui-pro/react`; nothing to install per option.
5. **Render each option** at `/_options/<view>/<a|b|c>` with the DESIGN.md theme loaded:

   | Router | Route file |
   | --- | --- |
   | Next.js App Router | `app/%5Foptions/<view>/<x>/page.tsx` (a plain `_options` folder is private and never routes; `%5F` makes the URL segment `_options`) |
   | Vite / React Router | route path `/_options/:view/:x` in a scratch module |

   ReUI block: `import { Page } from "@/components/blocks/<id>/page"; export default Page`. HeroUI or a composition: a client page plus scratch data in `components/options/`. States the shot must show (a tab, an open sheet) are reached with `--click` in step 6, not by editing the source.
6. **Build, serve, shoot** (production build; desktop + mobile, light; tools from `saas-ui-audit` → `.ui-audit/`):
   ```bash
   node_modules/.bin/next build && (node_modules/.bin/next start -p 3100 & echo $! > .ui-audit/server.pid)
   npx -y wait-on@8 -t 60000 http://localhost:3100
   node .ui-audit/screenshot.mjs --url http://localhost:3100 --routes /_options/<view>/a,/_options/<view>/b --out .ui-audit/options --themes light --full 0
   node .ui-audit/screenshot.mjs --url http://localhost:3100 --routes /_options/<view>/c --out .ui-audit/options --themes light --full 0 --click 'role=tab[name="Board"]'
   ```
   Vite: `node_modules/.bin/vite build && node_modules/.bin/vite preview --port 3100`. Every shot line must read `ok … status=200 … consoleErrors=0`.
7. **Contact sheet** (copy `<this skill>/scripts/contact-sheet.mjs` to `.ui-audit/` first; it needs the Playwright there):
   ```bash
   node .ui-audit/contact-sheet.mjs --shots .ui-audit/options --view <view> --title "<Archetype> · <View>" \
     --option "a=<approach>|<source>" --option "b=<approach>|<source>" --option "c=<approach>|<source>" \
     --recommended a --out .ui-audit/options/<view>-contact-sheet.png
   ```
   Open the PNG and check each tile shows the intended state on desktop and mobile; fix and reshoot before presenting.
8. **Present.** Send the contact sheet plus one line per option (approach, source, trade-off) and the recommended pick with its why. Accept "A", "B", "C" or a mix ("A, with B's filter bar"); a mix is recorded as the base option plus the borrowed part.
9. **Record and clean up.**
   - Add one row per view to `## Composition` in DESIGN.md, then `npx -y @google/design.md@0.4.0 lint DESIGN.md` (0 errors).
   - Delete scratch: `rm -rf "app/%5Foptions" components/options` (or the Vite scratch module) and the blocks of rejected options (`rm -rf components/blocks/<id>` after `rg -l "blocks/<id>" app components` returns nothing).
   - Shared primitives (`components/ui`, `components/reui`) and npm deps added by rejected blocks stay unless `rg` finds no importer.
   - Stop the server: `kill $(cat .ui-audit/server.pid)`. Rebuild once to prove nothing imports the deleted files.

`## Composition` row format:

```markdown
| Pipeline | A · Stage board | `@reui/solution-crm-7` (Board view) | B `@reui/data-grid-base-3`, C `@reui/solution-crm-8` | drag between stages is the daily job; one store also feeds table and calendar |
```

## View spec (custom brief)

Write it from the user's text, keep it under 15 lines, confirm before proposing approaches.

```markdown
**View:** <name> · **Archetype:** <closest or none>
**Jobs:** 1. <verb + object> 2. … (max 4)
**Data / fields:** <field (type)>, … ; volume <rows per day / total>
**Interactions:** filter by <fields>; sort by <fields>; detail via <inline | panel | page>; bulk <actions or none>
**Density:** <compact | comfortable>; numbers tabular, right-aligned
**States:** empty <what belongs + one action>; loading <skeleton shape>; error <what failed + retry>
**Responsive:** mobile <stacked cards | horizontal scroll grid | list>; detail <sheet | full page>
```

Example (brief: "a table of account movements, filter by account and date, see each movement's detail without leaving the view"):

```markdown
**View:** Account movements · **Archetype:** Fintech / banking
**Jobs:** 1. find a movement by account and date 2. check its detail (counterparty, reference, status) 3. export the filtered set
**Data / fields:** date (date), account (enum), description (text), counterparty (text), amount (money ±), balance (money), status (enum); ~200 rows/day
**Interactions:** filter by account, date range, type; sort by date, amount; detail via panel; bulk export
**Density:** compact; amounts tabular, right-aligned, sign colored by token
**States:** empty "No movements in this range" + Clear filters; loading row skeletons; error "Couldn't load movements" + Retry
**Responsive:** mobile stacked list grouped by day; detail full-height sheet
```

| Opt | Approach | Rendered from | Trade-off |
| --- | --- | --- | --- |
| A ★ | table + detail side sheet | `@reui/data-grid-base-1` (click a row name) + filter bar of `data-grid-filtering-1` | richest detail, list stays visible; sheet covers part of the grid |
| B | expandable rows | `@reui/data-grid-expansion-2` | detail inline with totals visible; long details push rows down |
| C | day-grouped timeline | `@reui/solution-crm-5` | best on mobile, reads like a statement; weaker for sorting and export |

## Snags

| Symptom | Fix |
| --- | --- |
| `/_options/...` returns 404 in Next | folder must be `app/%5Foptions`, not `app/_options` |
| Several `shadcn add` in one foreground command aborts or times out | one block per command, in the background; check `components/blocks/<id>` |
| A workspace block opens on the wrong view (Table instead of Board) | `--click 'role=tab[name="Board"]'` on that option's screenshot run |
| Detail-panel option shows only the list | `--click 'role=button[name="<first row name>"]'` to open the sheet before the shot |
| Mobile tile shows chips and buttons but no titles | the row's text column lacks `min-w-0 flex-1`; stack meta under the title below `sm` |
| Pro block demo data is in another domain (CRM activities for a bank view) | swap `components/blocks/<id>/components/data.ts*` in a scratch copy within the time box, or render as shipped and label it |
| Contact sheet exits "missing shots" | screenshot names are `_options_<view>_<x>-<desktop|mobile>-<theme>.png`; run both viewports with the same `--themes` |
