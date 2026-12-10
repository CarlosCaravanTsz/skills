# ReUI MCP workflow & markdown fallback

Official docs: `https://reui.io/docs/mcp`, `https://reui.io/docs/registry`, `https://reui.io/docs/agent-skills`.
Hosted endpoint: `https://mcp.reui.io` (Streamable HTTP). Fleet MCP asset: `mcp/engineering/reui/reui` (1.1.0).

## Tool map (19 MCP tools)

### Find (scored, intent-based discovery)

| Tool | Use when |
| --- | --- |
| `search` | Natural-language lookup across components, `c-*` examples, Pro blocks and icons. Returns ranked hits with install commands, preview links, thumbnails, docs links and components used. |
| `search_icons` | Resolve multiple icon concepts (`"save"`, `"user settings"`, `"deploy"`) in one call, optionally pinned to one style. Requires **Ultimate**; lower plans return empty with plan info. |
| `list_components` | List all 27 free ReUI custom primitives (`data-grid`, `gantt`, `event-calendar`, `cascader`, `kanban`, `filters`, `code-block`, `signature-pad`, …). |
| `list_block_groups` | Inspect the 7 top-level Pro block groups (`Application`, `Data Grid`, `Charts`, `Solutions`, `AI & Agents`, `eCommerce`, `Marketing`) with item counts. |
| `list_block_categories` | Narrow within a block group to discover specialized surfaces (e.g. `flow`, `rich-text-editor`, `whiteboard`, `dev-ops`, `ai-ops`, `sankey-chart`, `slope-chart`). |
| `list_example_categories` | Browse the 87 free `c-*` example categories (1,265 examples) when composing on a free plan or for focused micro-XPs. |
| `list_icon_categories` | Browse the 32 Ultimate icon categories (667 icons, 4 styles). |

### Read (inspect APIs & visuals before installing)

| Tool | Use when |
| --- | --- |
| `get_component` | Fetch inline API (props + usage) for one or many components in a single call. Always call this before editing component props — never rely on memory. Large APIs trim on heading boundaries and name dropped sections so you can request specific sections. |
| `get_examples` | Pull working example compositions for a primitive to adapt by reuse instead of hand-rolling. |
| `get_block`, `get_example`, `get_icon` | Full metadata for one item by exact slug: description, components used, dependencies, install command, preview link, docs link and thumbnail URL. |
| `get_thumbnail` | Retrieve hosted preview images of up to **4 blocks or examples** as image content. Use this to visually shortlist layout options *before* running `shadcn add`. |

### Plan & validate

| Tool | Use when |
| --- | --- |
| `compose_page` | Turn a full-page or module intent into ordered sections, each matched to the best Pro block (or closest free `c-*` example on a free plan) and labelled by fit strength. **Always call this first for whole screens.** |
| `validate_usage` | Check planned components and props against documented ReUI APIs *before* writing or finalizing code. Catches hallucinated props and Base/Radix mismatches early. |
| `get_audit_checklist` | Fetch ReUI-specific post-adaptation checks (run alongside `saas-ui-audit`). |

### Install & unlock

| Tool | Use when |
| --- | --- |
| `get_install_command` | Get the validated `shadcn` CLI command for an item (returns did-you-mean suggestions for mistyped slugs instead of broken commands). |
| `get_project_context` | Check required `components.json` registry setup and license-key config. |
| `get_agent_skill` | Pull ReUI's core workflow and topic index (1 topic per call) at runtime in environments without local skill files. |

## Standard tool-chaining recipes

### 1. New full screen or SaaS module (proactive composition)

```text
compose_page(intent)
  → search(specialized sub-surface or adjacent XP)
  → get_thumbnail([top 2–4 candidate blocks])      # visual shortlist before installing
  → present Core Composition + 1–3 New XP proposals to user
  → get_install_command(chosen items) → npx shadcn@latest add @reui/<id> -y
  → get_component([components used]) + get_examples(...)
  → adapt to DESIGN.md & real domain data
  → validate_usage(...) → get_audit_checklist() → saas-ui-audit
```

### 2. Key-view A/B/C comparison (fast pre-filter for `propose` mode)

1. Start from `references/archetypes.md` (or `search` for a custom brief).
2. Call `get_block` + `get_thumbnail` on 3–4 candidates to verify **layout distinctness** (e.g. board vs grid vs timeline — never three restyled grids).
3. Only install the 2–3 genuinely distinct finalists for `saas-ui-kickoff` → `references/propose.md` live contact sheets.

### 3. Composing a novel XP when no single block matches (`weakMatch`)

When `search` returns `weakMatch`, do **not** force a mismatched block:
1. Call `list_components` + `list_example_categories` to pick the right ReUI primitives (e.g. `gantt`, `filters`, `cascader`, `code-block`, `tree`, `sortable`, `resizable`, `trace`, `signature-pad`).
2. Call `get_component` + `get_examples` on each primitive.
3. Combine them inside the existing `app-shell-*` with stock shadcn layout/overlay primitives (`sheet`, `tabs`, `dialog`, `command`).
4. Run `validate_usage` before shipping.

### 4. Upgrading or fixing an existing screen

1. Inspect existing imports and `components.json` (`<base>-<variant>` style — check for Base UI vs Radix UI prop mismatches, e.g. `render` vs `asChild`).
2. Call `get_component` for each ReUI primitive in the file and `validate_usage` on current props.
3. Call `search` + `get_thumbnail` to spot higher-craft ReUI blocks or micro-XPs (filter bar, detail sheet, inline chart, command palette) that elevate the screen.
4. Run `get_audit_checklist` + `saas-ui-audit`.

## Auth, plan tiers & troubleshooting

| Signal | Meaning & action |
| --- | --- |
| Result has `locked: true` / `unlock` field | Item exists in Pro or Ultimate, but current credential is on a lower tier. Tell the user the exact block name and tier needed, and offer a free composition from ReUI primitives + `c-*` examples instead of pretending the item does not exist. |
| Daily allowance message | Free account hit its UTC-midnight request cap. Switch to the `.md` twin fallback below until reset, or connect a Pro/Ultimate license key. |
| `invalid_grant` or tools silently fail after browser OAuth | OAuth refresh token expired (60-day window) or was revoked. Retrying never fixes it — ask the user to reconnect/re-sign-in to the ReUI MCP server. |
| `401` with personal token or `${VAR}` header | Either the client sent `${REUI_LICENSE_KEY}` / `${REUI_MCP_TOKEN}` literally without expanding env vars, or a personal token expired (no grace period or refresh — replace at ReUI Account → MCP). Note: Antigravity CLI does not expand `${VAR}` in `.agents/mcp_config.json` headers; use OAuth or user-level config. |
| `search_icons` returns 0 rows with plan notice | Icons require an **Ultimate** license. Use `lucide-react` (single icon set) for Free/Pro projects. |

## Fallback when MCP is unavailable

Every ReUI documentation page, primitive, example category, block category and individual block exposes a clean markdown twin (metadata, install command, `When to use`, `When not to use`, `Differentiation` — never Pro source):

| Need | Markdown URL |
| --- | --- |
| Full catalog index (27 primitives, 87 example categories, 687 blocks in 7 groups, 24 templates) | `https://reui.io/llms.txt` |
| Every block & example (one line each) | `https://reui.io/llms-full.txt` |
| Block category comparison (`When to use` / `When not to use`) | `https://reui.io/blocks/<group>/<category>.md` (e.g. `https://reui.io/blocks/application/flow.md`) |
| Single block facts & differentiation | `https://reui.io/blocks/<group>/<category>/<id>.md` |
| Component primitive docs (Base UI or Radix UI) | `https://reui.io/docs/components/base/<name>.md` (or `/radix/`) |
| Example category chooser | `https://reui.io/components/<category>.md` |
| Inspect files & deps before installing | `npx shadcn@latest view @reui/<id> \| head -c 2000` |
