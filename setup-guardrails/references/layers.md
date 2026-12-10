# Layers

Adoption: **always** = every repo. **when-applicable** = adopt when the trigger holds, else record "skip"
with the reason. **opt-in** = propose to the owner with the trigger evidence; install only after a yes.
detect.py computes the decision column from these triggers.

| Id | Layer | Enforces | Runs in | Adoption | Trigger (detect.py) |
| --- | --- | --- | --- | --- | --- |
| L1 | Commit hygiene | forbidden files, secret scan, token budget (bytes/4), forward-only migrations, format of staged files | pre-commit + CI (--range) | always | - |
| L2 | Static gates | format, lint, typecheck with strict flags | check fast + CI | always | - |
| L3a | Dead code | unused files, exports and dependencies | check fast + CI | always | - |
| L3b | Boundaries | import rules between modules, no cycles, entry points only | check fast + CI | when-applicable | monorepo, several stacks, >= 40 source files, or already configured |
| L4 | Supply chain | frozen lockfile install, dependency audit, pinned tool versions, secret scan of the PR range | install + CI | always | - |
| L5a | Integration / e2e | behavior through real services and the real UI | CI (full) | when-applicable | UI or service framework, or an e2e runner present |
| L5b | Property tests | invariants of pure logic on generated inputs | check fast + CI | when-applicable | a test runner exists |
| L5c | Model-based tests | stateful module vs a reference model | check fast + CI | opt-in | >= 3 state-machine signals |
| L5d | Mutation tests | the tests catch injected bugs | scheduled CI | opt-in | >= 30 source files and tests present |
| L6 | Formal methods | a stated property on every case in scope | on demand + CI | opt-in | >= 50 source files and concurrency/state/money signals |
| L7 | Runtime invariants | parse at boundaries, assertions at mutation points, observability | code + review | when-applicable | service boundary (HTTP, DB) detected |
| L8 | CI gate | the same gates, authoritative; hooks can be skipped | CI | always | - |
| L9 | Judgment and feedback | CODING_STANDARDS (judgment only), rule-to-enforcer table, adversarial review, lessons to structure | review | always | - |

## Hand-offs (do not reimplement)

| Need | Delegate to |
| --- | --- |
| L5a journeys that drive the real app with evidence | pstack create-verification-skill (maintain-verification-skill later) |
| L6 property, model and proof | pstack create-formal-verification-skill; read TLA+ results with pstack statechart |
| L5c / L6 statecharts and state machines in code | pstack statechart (TLA+ / Lean models); XState in TS, hypothesis.stateful in Python, rapid.StateMachine in Go, proptest-state-machine in Rust |
| L9 adversarial review of a risky diff | pstack interrogate (multi-model, findings proven by runs) |
| L9 repeated mistakes become checks | pstack correct, principle-encode-lessons-in-structure |
| L9 prose that should be checks | pstack no-prose |

## Runs-in vocabulary

- **pre-commit**: the hook calls .guardrails/hygiene.sh only. Under 5 s. No full test runs.
- **check fast**: .guardrails/check.sh fast. Local, before commit or review. Same gates CI runs first.
- **CI (full)**: install, hygiene --range, check full. The merge gate.
- **scheduled**: .guardrails/check.sh scheduled, weekly. Reports, never blocks merges.
- No pre-push gate: pushing work in progress stays possible. CI decides.
