# ReUI Pro options per archetype key view (propose mode)

Flow, rules and scripts: `saas-ui-kickoff/references/propose.md`. This file lists verified Pro blocks to compare (12 product archetypes).

- **Fast visual shortlist (with ReUI MCP):** call `get_block` + `get_thumbnail` on the 2–3 options first to compare by eye before installing anything. Run full Playwright contact sheets (`propose.md`) for live theme + domain-data comparisons.
- **Install:** `npx shadcn@latest add @reui/<id> -y` (authenticated `@reui` registry, `REUI_LICENSE_KEY` in env; see `SKILL.md` Step 1). One block per command.
- **Distinctness and fit:** MCP `get_block`, or `https://reui.io/blocks/<group>/<category>/<id>.md` → `### When to use`, `## Differentiation`.
- ★ = recommended. Click = state to reach before the shot (`screenshot.mjs --click`).
- Archetypes 1–7 verified in the authenticated registry on 2026-12-08; Archetypes 8–12 verified against `https://reui.io/llms-full.txt` on 2026-12-09.

## 1. CRM

| View | Opt | Approach | Block | Why / note |
| --- | --- | --- | --- | --- |
| Pipeline | A ★ | stage board, drag to settle a stage | `solution-crm-7` (click `role=tab[name="Board"]`) | one store feeds board, table, calendar and timeline; a drop writes the stage |
| | B | faceted deal grid with pinned priority rows | `data-grid-base-3` | for reps who scan amounts and close dates more than stages |
| | C | forecast-call lanes with rep rollups and target | `solution-crm-8` | for managers running a forecast call; lanes are calls, not stages |
| Contact list | A ★ | grid + detail sheet + bulk owner | `solution-crm-3` | list stays in context while editing one contact |
| | B | lead-score grid with engagement trends, pinned rows | `data-grid-base-2` | prioritizing outreach by score |
| | C | prospect database with filter builder and intent cards | `data-grid-advanced-23` | large B2B lists filtered by many fields |
| Deal record | A ★ | detail sheet over the list (inline stage, win probability) | `solution-crm-4` | quick edits without leaving the pipeline |
| | B | deal desk: queue + stage path + line items + buyer thread | `solution-crm-9` | complex deals worked as a full page |
| Activity log | A ★ | day-bucketed timeline with type and owner filters | `solution-crm-5` | reads like a journal; filters cover the common questions |
| | B | team feed with per-event action menu | `timeline-4` | acting on events (reply, assign) from the feed |
| | C | slide-out activity sheet | `timeline-8` | activity as a side panel on any record page |

Lighter pipeline alternative (static lanes, no write path): `solution-crm-2`, `kanban-board-3`.

## 2. Scheduling / booking

| View | Opt | Approach | Block | Why / note |
| --- | --- | --- | --- | --- |
| Week calendar | A ★ | full calendar: month, week, day, agenda, drag to edit | `event-calendar-1` | covers every view switch with one component |
| | B | calendar workspace with mini month, calendar list, up-next agenda | `event-calendar-2` | multi-calendar users who plan from the agenda |
| | C | appointment calendar with day/week and double-book alerts | `solution-bookings-2` | service businesses where conflicts cost money |
| Booking flow | A ★ | month calendar with availability dots + time slots | `schedule-4` | familiar public booking pattern |
| | B | single date + duration toggle + scrollable slots | `schedule-9` | sessions of variable length |
| | C | scheduler card with duration and recurrence | `schedule-3` | internal recurring meetings |
| Availability / resources | A ★ | per-practitioner columns with holds | `event-calendar-5` | staff-as-columns makes gaps visible |
| | B | shift roster with coverage and double-booking guard | `event-calendar-4` | workforce coverage planning |
| | C | room board, drag to move stays, guest worklist | `solution-bookings-4` | multi-day resource stays (rooms, equipment) |
| Appointment detail | A ★ | detail sheet with deposit payment and booking timeline | `solution-bookings-3` | opens over the calendar |
| | B | front desk: arrivals, staff load, booking sheets | `solution-bookings-1` | day-of operations screen |

## 3. E-commerce / POS

| View | Opt | Approach | Block | Why / note |
| --- | --- | --- | --- | --- |
| Catalog / product admin | A ★ | SKU ops dashboard with stock-health bar and tabbed grid | `solution-inventory-1` | admin list with health at a glance |
| | B | product KPI grid with photo tiles and revenue trends | `data-grid-advanced-8` | merchandisers comparing products |
| | C | add-to-cart product tiles | `product-grid-3` | POS / storefront picking by image |
| Order detail | A ★ | order details page | `solution-inventory-11` | operator view: items, payment, fulfillment |
| | B | receipt with fulfillment timeline | `receipt-2` | customer-facing tracking |
| | C | statement receipt with metadata sidebar | `receipt-5` | printable / accounting view |
| Checkout / register | A ★ | two-pane express checkout with summary rail | `checkout-4` | fewest steps for returning buyers |
| | B | multi-step checkout with stepper and sticky summary | `checkout-1` | first-time buyers, address + shipping steps |
| | C | table cart with quantity steppers + summary | `shopping-cart-3` | register-style line list; pair with `product-grid-3` for a POS screen (no dedicated POS block) |
| Inventory | A ★ | full-page stock ledger with health metrics | `solution-inventory-2` | source of truth per SKU |
| | B | low-stock reorder queue with bulk create PO | `solution-inventory-3` | action-first: what to reorder today |
| | C | product stock planner | `solution-inventory-7` | forward planning per product |

## 4. Analytics

| View | Opt | Approach | Block | Why / note |
| --- | --- | --- | --- | --- |
| Overview dashboard | A ★ | product dashboard with scored signal backlog | `solution-analytics-1` | turns metrics into a ranked to-do |
| | B | KPI sparklines + stacked charts + sortable orders | `dashboard-7` | revenue-centric overview |
| | C | tabbed metric switcher over one composed chart | `dashboard-4` | one big chart, many metrics |
| Metric deep dive | A ★ | single-metric page with target-tracked trend | `solution-analytics-8` | one metric, its target and drivers |
| | B | performance grid with in-cell sparklines and bullet charts | `data-grid-advanced-1` | many entities against one metric |
| Funnel / cohort | A ★ | activation funnel with conversion chart and segment mix | `solution-analytics-3` | where users drop, step by step |
| | B | cohort retention curve + cohort table | `solution-analytics-4` | when users drop, by signup cohort |
| | C | Sankey conversion/funnel flow with drop-off leak nodes | `chart-49` (or `chart-53`) | visual flow tracing from source to conversion |
| Event explorer | A ★ | event catalog with chart grid | `solution-analytics-5` | browse events and their volume |
| | B | request log grid with status volume chart, drag to zoom | `data-grid-base-9` | raw event rows with a time brush |

## 5. Fintech / banking

| View | Opt | Approach | Block | Why / note |
| --- | --- | --- | --- | --- |
| Account movements | A ★ | ledger grid with multi-field filter bar (account, date, type) | `data-grid-filtering-1` | filters are the main job; add the detail sheet pattern from `data-grid-base-1` |
| | B | expandable rows with actuals / plan / variance | `data-grid-expansion-2` | detail inline, totals stay visible |
| | C | spending feed with period tabs and category icons | `list-7` | mobile-first consumer view |
| Balances overview | A ★ | balances grid with trends, bulk actions and sheets | `data-grid-base-1` | many accounts or customers |
| | B | balance card with multi-currency allocation bar | `stats-5` | one wallet, several currencies |
| | C | ranked inflows list with period tabs | `list-3` | where money comes from |
| Payment / transfer flow | A ★ | one-page two-column form + summary | `checkout-6` | short flows, everything visible |
| | B | three-step wizard with validation and review | `wizard-1` | regulated flows needing a review step |
| Invoices | A ★ | invoice ledger with past-due recovery | `solution-billing-1` | operator workspace |
| | B | invoice grid with collection timeline and next steps | `data-grid-advanced-28` | collections focus |
| | C | expandable dunning queue | `solution-billing-6` | failed-payment recovery only |

## 6. Internal tool / ops

| View | Opt | Approach | Block | Why / note |
| --- | --- | --- | --- | --- |
| Work queue | A ★ | ticket grid with SLA countdown, status filters, bulk assign | `data-grid-base-5` | dense triage by SLA |
| | B | escalation board with SLA chips and priorities | `kanban-board-6` | status-driven flow, few items |
| | C | queue with collapsible status groups and attention filters | `solution-agents-2` | grouped list, mobile friendly |
| Record detail / edit | A ★ | detail page with sidebar tabs | `solution-users-2` | deep records with many sections |
| | B | detail sheet over the list | `solution-crm-4` | quick edits in context |
| | C | tabbed admin form with sticky audit rail | `form-5` | edit-heavy records needing history |
| Approvals | A ★ | request queue with inline approve and policy review | `solution-users-5` | decide without opening each item |
| | B | risk-tiered inbox with bulk approve / reject | `solution-agents-5` | high volume |
| | C | review board with risk badges and reviewer avatars | `kanban-board-10` | periodic reviews moving through stages |
| Audit log | A ★ | day-grouped timeline with expandable event details, CSV export | `solution-users-6` | human-readable trail |
| | B | log grid with volume chart and drag to zoom | `data-grid-base-9` | machine events, time-window analysis |

## 7. AI / chat

| View | Opt | Approach | Block | Why / note |
| --- | --- | --- | --- | --- |
| Chat thread | A ★ | copilot shell: streaming transcript + recent chats | `ai-chat-1` | standard full-page assistant |
| | B | branching thread with versions, sources, artifacts | `ai-chat-9` | research and code answers |
| | C | scoped sources with structured answers | `ai-chat-10` | answers as cards and tables, not prose |
| Assistant panel | A ★ | docked panel beside the page with insert into draft | `ai-chat-2` | assistant works on the current document |
| | B | right sidebar that pushes the page, replies to a quote | `ai-chat-4` | reading-heavy pages |
| | C | corner popup with history and expand | `ai-chat-13` | light help on any page |
| Agent run / trace | A ★ | run detail with inline step trace and settings | `solution-agents-3` | debug one run end to end |
| | B | live feed with summary, detailed and raw log views | `agent-activity-2` | watching runs as they stream |
| | C | run console that stops at approval steps | `agent-activity-1` | human-in-the-loop agents |
| Welcome / composer | A ★ | welcome with prompt starters and docked composer | `ai-chat-3` | empty state that teaches |
| | B | connected-apps scope picker on the welcome screen | `ai-chat-5` | answers grounded in work apps |

## 8. DevOps / SRE / platform

| View | Opt | Approach | Block | Why / note |
| --- | --- | --- | --- | --- |
| Deployments & releases | A ★ | promotion lanes + live canary rollout + release sheet | `solution-dev-ops-3` | full release lifecycle and promotion gates |
| | B | environment release lanes with 6-stage meters | `chart-38` | compact multi-service status matrix |
| | C | release readiness board with risk badges & checklists | `kanban-board-8` | team-coordinated release sign-off |
| SLO & reliability | A ★ | SLO console with error-budget burn-down & objective sheet | `solution-dev-ops-5` | full SRE error-budget workspace |
| | B | concentric radial rings per SLO objective | `chart-7` | executive health overview |
| | C | live error-budget runway slope chart | `chart-50` | compares burn trajectory across services |
| Scheduled jobs & pipelines | A ★ | cron console with run-history bars, cron editor & sheet | `solution-dev-ops-1` | operator triage + schedule editing |
| | B | pipeline run canvas with dependency replay & approval gate | `flow-3` | visual DAG replay for multi-step jobs |
| Security & audit | A ★ | infra audit log with outcome chart, saved views & diff sheet | `solution-dev-ops-2` | change-diff investigation |
| | B | edge firewall console with ordered rules & traffic log | `solution-dev-ops-4` | rule priority + live block telemetry |

## 9. AI Ops & agent control plane

| View | Opt | Approach | Block | Why / note |
| --- | --- | --- | --- | --- |
| Control plane overview | A ★ | AI ops dashboard with provider failover timeline & token chart | `solution-ai-ops-1` | model reliability + traffic health |
| | B | agent ops dashboard with run queue, throughput & incidents | `solution-agents-1` | autonomous fleet operations |
| Prompts & policies | A ★ | prompt registry queue with table/card toggle | `solution-ai-ops-3` | browse, filter and promote prompt versions |
| | B | full-page prompt editor with config & evaluation details | `solution-ai-ops-4` | iterate and test one prompt deeply |
| | C | safety policy wizard with stepper rail & coverage table | `solution-ai-ops-7` | guided guardrail authoring |
| Agent governance & memory | A ★ | tool access matrix with approval routing & policies | `solution-agents-4` | least-privilege tool control per agent |
| | B | agent memory manager with scope rail & confidence grid | `solution-agents-9` | inspect and prune learned facts |
| | C | MCP call attribution table with refused scopes & Grant | `agent-activity-4` | audit external MCP tool calls |
| Token spend & quotas | A ★ | AI cost dashboard with spend pace & provider cost grid | `solution-ai-ops-9` | budget monitoring across providers |
| | B | interactive usage planner with stepped token ruler | `ai-usage-1` | forecast monthly spend by model mix |
| | C | spend fan-out map by model, team, agent & API key | `ai-usage-2` | chargeback and attribution |

## 10. Project / product management & planning

| View | Opt | Approach | Block | Why / note |
| --- | --- | --- | --- | --- |
| Roadmap / timeline | A ★ | split-pane project Gantt with resizable tree & inline edit | `gantt-1` | dates, dependencies and progress at a glance |
| | B | stage-grouped roadmap grid with collapsible categories | `data-grid-grouping-1` | dense triage without a horizontal timeline |
| | C | vote-weighted feature roadmap board across delivery stages | `kanban-board-4` | product-discovery prioritization |
| Sprint & task workspace | A ★ | issue tracking board with 6 columns & completion meters | `kanban-board-1` | daily sprint execution |
| | B | spreadsheet task grid with cell-range editing & undo | `data-grid-editing-5` | keyboard-first bulk editing |
| | C | Excalidraw sprint whiteboard with capacity lanes & decision log | `whiteboard-2` | collaborative live planning session |
| Specs & docs | A ★ | Tiptap page editor with slash commands, mentions & outline rail | `rich-text-editor-2` | structured specs and product docs |
| | B | collaborative Yjs editor with live cursors & comments | `rich-text-editor-4` | multiplayer drafting |
| | C | AI document assistant with streamed edits & review dock | `rich-text-editor-5` | AI-assisted authoring with accept/reject |

## 11. Workflow automation & data pipelines

| View | Opt | Approach | Block | Why / note |
| --- | --- | --- | --- | --- |
| Workflow canvas | A ★ | automation canvas with step cards (owner, duration, status) | `flow-1` | general business automation builder |
| | B | AI agent flow tree with auto layout & named branch paths | `flow-2` | branching agent orchestration |
| | C | data pipeline replay canvas with human approval gate | `flow-3` | operational ETL/data pipelines |
| Impact & playbooks | A ★ | growth driver map linking initiatives to north-star metric | `flow-4` | KPI tree / metric causation |
| | B | agent playbook Gantt with enforced stage deps & retry lanes | `gantt-3` | time-bound multi-stage orchestration |
| | C | playbook builder wizard with live summary & tool allowlist | `solution-agents-6` | guided non-canvas setup |

## 12. Field ops, logistics & workspace drive

| View | Opt | Approach | Block | Why / note |
| --- | --- | --- | --- | --- |
| Live fleet & dispatch | A ★ | live street map with routes, van panel & stop reassignment | `solution-map-1` | spatial dispatch and live route exceptions |
| | B | hour-grid day dispatch Gantt with technician rows | `gantt-2` | time-slot assignment across field crew |
| | C | workforce coverage dashboard with crew table & forecast | `dashboard-6` | supply vs demand staffing overview |
| Team files & assets | A ★ | drive explorer with folder tree rail + list/grid toggle | `solution-files-1` | full workspace drive experience |
| | B | shared drive tree grid with drag-reparenting & tri-state checks | `data-grid-drag-drop-4` | bulk metadata and folder reorganization |
| Multi-day itineraries / venues | A ★ | day-tabbed itinerary builder with timing & margin checks | `solution-travel-2` | structured multi-stop schedules |
| | B | interactive 3D venue/circuit twin synced with 2D plan | `solution-digital-twin-1` (or `2`) | physical space selection or live telemetry |
