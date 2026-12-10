# HeroUI Pro options per archetype key view (propose mode)

Flow, rules and scripts: `saas-ui-kickoff/references/propose.md`. This file only lists what to render.

- HeroUI Pro ships components, not page blocks: each option is a composition. Render it in a scratch client page with scratch data in `components/options/`.
- Imports: Pro from `@heroui-pro/react`, OSS from `@heroui/react` (installed by SKILL.md step 1). Exact props: Pro MCP `get_component_docs` or `https://heroui.pro/docs/react/components/<kebab-name>.mdx`.
- Not in the root entry (optional peers): import from the subpath. `@heroui-pro/react/kpi`, `/area-chart`, `/bar-chart`, `/line-chart`, `/pie-chart`, `/composed-chart` (peer `recharts`), `/number-stepper`, `/resizable` (peer `react-resizable-panels`), `/chat-tool`, `/code-block` (peer `shiki`: `npm i -E shiki@<ver>` first).
- No UI SDK exception for HeroUI: fill gaps with HeroUI OSS + Pro components only.
- ★ = recommended. Every name below resolved from `@heroui/react` 3.2.8 or `@heroui-pro/react` 1.0.1 (root or subpath) on 2026-12-08.
- Pro templates (`template-crm`, `template-dashboard`, `template-email`, `template-chat` at heroui.pro) are layout references only; compose from components.

## CRM

| View | Opt | Approach | Components | Why / note |
| --- | --- | --- | --- | --- |
| Pipeline | A ★ | stage board, drag between stages | `Kanban` (+ `useKanban`, `useKanbanColumn`), `Chip` | drag is the daily job; keyboard drag built in |
| | B | sortable deal grid with selection | `DataGrid` (`allowsSorting`, `selectionMode="multiple"`), `ActionBar`, `Chip` | scanning amounts and dates; bulk owner change |
| | C | next-step list by close date | `ListView` (`ListView.ItemAction`), `Chip`, `Button` | action-first view for reps on mobile |
| Contact list | A ★ | grid + side sheet | `DataGrid`, `Sheet`, `SearchField` | edit without losing the list |
| | B | card grid of contacts | `ItemCardGroup`, `ItemCard`, `Avatar` | relationship-led teams, small lists |
| Contact / deal record | A ★ | record page: summary + tabs + activity | `Tabs`, `Timeline`, `KPIGroup`, `Widget` | deep records |
| | B | sheet over the list | `Sheet`, `Timeline`, `Disclosure` | quick edits in context |
| Activity log | A ★ | timeline feed | `Timeline`, `Avatar`, `Chip` | journal-style reading |
| | B | filterable list with actions | `ListView`, `Segment` (type filter), `ContextMenu` | acting on events |

## Scheduling / booking

| View | Opt | Approach | Components | Why / note |
| --- | --- | --- | --- | --- |
| Week calendar | A ★ | day / week / month agenda with drag | `Agenda` (+ `useAgenda`) | one component for every view switch |
| | B | calendar + up-next list | `Calendar`, `ListView`, `Widget` | planning from a list |
| Booking flow | A ★ | month calendar + slot picker | `Calendar`, `RadioButtonGroup` (slots), `Button` | familiar public booking |
| | B | stepped booking | `Stepper`, `Calendar`, `RadioButtonGroup`, `Form` | service, staff and time as steps |
| Availability / resources | A ★ | resource columns in the agenda | `Agenda` (resource events), `Chip` | staff-as-columns shows gaps |
| | B | availability grid | `DataGrid` with `CellSwitch` / `CellSelect` | weekly availability editing |
| Appointment detail | A ★ | sheet with timeline | `Sheet`, `Timeline`, `Chip` | opens over the calendar |
| | B | modal summary | `Modal`, `Disclosure` | short detail, quick actions |

## E-commerce / POS

| View | Opt | Approach | Components | Why / note |
| --- | --- | --- | --- | --- |
| Catalog / product admin | A ★ | product grid with inline edits | `DataGrid` (`CellSelect`, `CellSwitch`), `ActionBar` | bulk edits on many SKUs |
| | B | product cards | `ItemCardGroup`, `ItemCard`, `Chip` | image-led catalogs, POS tiles |
| Order detail | A ★ | page with line items + fulfillment timeline | `DataGrid` (lines), `Timeline`, `Widget` | operator view |
| | B | sheet over the order list | `Sheet`, `ListView`, `Timeline` | quick lookup from the list |
| Checkout / register | A ★ | two-pane: product tiles + cart | `ItemCardGroup`, `ListView` (cart), `NumberStepper`, `Button` | POS register on tablet |
| | B | stepped checkout | `Stepper`, `Form`, `RadioButtonGroup`, `Widget` (summary) | online checkout with shipping steps |
| Inventory | A ★ | stock grid with health chips | `DataGrid`, `Chip`, `TrendChip` | source of truth per SKU |
| | B | reorder queue | `ListView` (`selectionMode="multiple"`), `ActionBar` | action-first: what to reorder |

## Analytics

| View | Opt | Approach | Components | Why / note |
| --- | --- | --- | --- | --- |
| Overview dashboard | A ★ | KPI row + chart widgets | `KPIGroup`, `KPI`, `Widget`, `AreaChart`, `BarChart` | standard overview |
| | B | one composed chart with metric tabs | `Segment`, `ComposedChart`, `KPI` | one big chart, many metrics |
| Metric deep dive | A ★ | metric page: trend + breakdown grid | `LineChart`, `DataGrid`, `TrendChip` | one metric and its drivers |
| | B | widget grid of segments | `Widget`, `BarChart`, `PieChart` | compare segments visually |
| Funnel / cohort | A ★ | funnel bars with step conversion | `BarChart` (horizontal), `KPIGroup` | where users drop |
| | B | cohort grid with tinted cells | `DataGrid` (custom `cell`), `LineChart` | when users drop |
| Event explorer | A ★ | event grid + volume chart | `BarChart`, `DataGrid` (virtualized) | raw events with time context |
| | B | event list with detail sheet | `ListView`, `Sheet`, `CodeBlock` | inspect payloads |

## Fintech / banking

| View | Opt | Approach | Components | Why / note |
| --- | --- | --- | --- | --- |
| Account movements | A ★ | grid + filters + detail sheet | `DataGrid`, `Select` (account), `DateRangePicker`, `Sheet` | filters are the main job |
| | B | expandable rows | `DataGrid` with `Disclosure` rows in a custom `cell` | detail inline |
| | C | day-grouped list | `ListView` with date headers, `NumberValue` | mobile-first feed |
| Balances overview | A ★ | KPI balances + accounts grid | `KPIGroup`, `KPI`, `DataGrid` | many accounts |
| | B | account cards with sparkline | `ItemCardGroup`, `ItemCard`, `AreaChart` (sparkline) | few accounts, consumer feel |
| Payment / transfer flow | A ★ | one-page form + summary | `Form`, `NumberField`, `Select`, `Widget` | short flows |
| | B | stepped with review | `Stepper`, `Form`, `AlertDialog` (confirm) | regulated flows |
| Invoices | A ★ | invoice grid with status and bulk actions | `DataGrid`, `Chip`, `ActionBar` | operator workspace |
| | B | invoice list + preview pane | `ListView`, `Resizable`, `Surface` | read and send one at a time |

## Internal tool / ops

| View | Opt | Approach | Components | Why / note |
| --- | --- | --- | --- | --- |
| Work queue | A ★ | ticket grid with filters and bulk assign | `DataGrid`, `ActionBar`, `Chip` | dense triage |
| | B | status board | `Kanban` | flow by status, few items |
| | C | grouped list | `ListView`, `Segment` (status) | mobile friendly |
| Record detail / edit | A ★ | page with tabs and form sections | `Tabs`, `Form`, `Fieldset`, `Timeline` (history) | deep records |
| | B | sheet over the list | `Sheet`, `Form` | quick edits |
| Approvals | A ★ | approval inbox with inline decisions | `ListView`, `ApprovalCard`, `ActionBar` | decide without opening |
| | B | board by review stage | `Kanban`, `Chip` | periodic reviews |
| Audit log | A ★ | day-grouped timeline with expandable details | `Timeline`, `Disclosure` | human-readable trail |
| | B | log grid | `DataGrid` (virtualized), `SearchField` | machine events |

## AI / chat

| View | Opt | Approach | Components | Why / note |
| --- | --- | --- | --- | --- |
| Chat thread | A ★ | full-page thread with history sidebar | `ChatConversation`, `ChatMessage`, `PromptInput`, `ChatListView`, `Sidebar` | standard assistant |
| | B | thread with reasoning and sources | `ChatConversation`, `Reasoning`, `ChainOfThought`, `ChatSource` | research answers |
| Assistant panel | A ★ | docked resizable panel | `Resizable`, `ChatConversation`, `PromptInput` | assistant works on the page |
| | B | drawer assistant | `Drawer`, `ChatConversation`, `PromptInput` | help on demand |
| Agent run / trace | A ★ | run trace with tool calls | `ChainOfThought`, `ChatTool`, `Timeline` | debug one run |
| | B | approvals inline in the thread | `ChatConversation`, `ApprovalCard`, `ChatTool` | human-in-the-loop |
| Welcome / composer | A ★ | prompt suggestions + composer | `PromptSuggestion`, `PromptInput`, `ModelSelector` | empty state that teaches |
| | B | command-style composer | `Command`, `PromptInput` | power users |
