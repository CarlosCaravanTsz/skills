# Composition Council & post-build design critique

Optional 1-round adversarial review with three distinct flagship models at **High** reasoning effort to select the best ReUI blocks, templates/blueprints and new XPs for high-leverage screens — plus optional post-build visual critique with `impeccable`.

## When to run the council

| Scope | Run council? | Why |
| --- | --- | --- |
| App shell & navigation architecture (`app-shell-1..36`) | **Yes** | Sets the layout grammar for every screen in the app |
| Product **Key Views** (2–4 screens users live in daily) | **Yes** | Highest UX leverage; prevents settling for generic CRUD |
| **Proactive New XP** selection (`flow`, `gantt`, `rich-text-editor`, `sankey`, `ai-ops`, `dev-ops`, `map`, etc.) | **Yes** | Asymmetric model lenses surface bold XPs while killing gimmicks |
| Standard utility screens (Auth, Settings, Forms, Toasts, Empty states) | **No** | Use `reui-saas` defaults (`references/categories.md`) directly |

## Precondition: MCP-verified Candidate Dossier (never debate from memory)

Before invoking the council, the lead agent **must** gather real items from ReUI MCP (`compose_page`, `search`, `get_block`, `get_thumbnail`) — or ReUI `.md` twins when MCP is unavailable — and pass a concise **Candidate Dossier** to all three delegates:

1. **Product & View Spec** (≤ 15 lines: domain, user jobs, data volume, mobile needs).
2. **`DESIGN.md` summary** (aesthetic, density, confirmed `<base>-<variant>` ReUI style, non-negotiable Do's/Don'ts).
3. **Verified ReUI shortlist** (4–6 real `@reui/*` block/primitive IDs + 1-line summary, components used, and preview/thumbnail links; plus any relevant Ultimate template blueprint from `references/xp-catalog.md`).
4. **Candidate New XPs** (2–4 domain-triggered ideas from `references/xp-catalog.md` with verified `@reui/*` IDs).

Delegates stay **strictly read-only** and may only pick from verified ReUI IDs (or explicitly request a targeted MCP lookup if a gap exists).

## Council roster (1 round, High reasoning effort)

| Delegate model | Reasoning | Role & lens | Must deliver |
| --- | --- | --- | --- |
| **Opus 5.5** | `High` | **Pragmatic Core Architect** | Defends the cleanest, highest-density, lowest-friction core composition (1 block family per screen, clean data wiring, mobile resilience, fast path to production). |
| **Neon** | `High` | **Proactive XP Frontier Designer** | Challenges safe/boring defaults; champions differentiated modern SaaS patterns and 1–3 high-leverage New XPs from ReUI's deeper catalog that genuinely unlock new user value. |
| **GPT 6.2 Sol** | `High` | **Adversarial Critic & `DESIGN.md` Judge** | Red-teams both lenses: kills gimmicks and bloat, flags `DESIGN.md` clashes (multiple primary buttons, mixed chrome, density/radius drift, missing states, mobile breakage), scores each candidate `1–10`, and forces 2–3 genuinely distinct finalists. |

### How to run it

- **In T3 Code:** call `orchestrator_capabilities` once to resolve **Opus 5.5**, **Neon**, and **GPT 6.2 Sol** with `High` reasoning effort, then launch all three in parallel via `delegate_task` (read-only) with the same Candidate Dossier and their role brief.
- **Availability rule:** if any named model is unavailable in the current environment, report which model is missing to the user instead of silently substituting it.
- **Outside T3 Code:** use the harness's subagent delegation for those models if supported; otherwise state that multi-model delegation is unavailable and wait for the user (or run the 3 lenses sequentially only if the user asks).

### Synthesis rules (hard cap: 1 round)

1. **No frankenstein hybrids:** never merge two shells' or two dashboards' chrome just to appease every delegate.
2. **Enforce distinctness:** synthesize the council into **2–3 genuinely distinct options** (Option A ★ recommended + B/C trade-offs, each differing in layout/interaction) plus **1–3 vetted New XP proposals**.
3. **Surface disagreements concisely:** list where Opus 5.5, Neon, and GPT 6.2 Sol agreed, where they clashed, and the GPT 6.2 Sol risk flags.
4. **User decides:** present the concise brief (or render the 2–3 finalists via `propose.md` contact sheets) and wait for the user's pick before installing blocks.

## Post-build visual critique (`impeccable` companion)

After installing the chosen blocks, adapting them to `DESIGN.md` (`reui-saas` Step 4) and passing `saas-ui-audit` (binary PASS/FAIL):

- On **Key Views** (or when extra visual polish is requested), optionally run **`impeccable`** (`critique` or `polish`) to sharpen hierarchy, rhythm, typography and subtle craft beyond binary lint/audit checks.
- **Precedence holds:** `DESIGN.md` > `reui-saas` > `impeccable` > `saas-ui-audit`. Use `impeccable` to refine craft within the project's tokens and ReUI primitives — never let it replace the established design system or swap out ReUI blocks.
