---
name: setup-guardrails
description: Set up or audit a repo's automated guardrails (commit hygiene, lint/type/boundary gates, tests, supply chain, CI) matched to its stack. Use when adding quality gates to a TS/JS, Python, Go or Rust repo, or re-checking existing ones.
metadata:
  version: 1.0.0
---

# Setup guardrails

Leave the repo with one data file of gates (.guardrails/gates) that runs the same locally and in CI,
a pre-commit hygiene hook, and judgment-only standards. Every mechanical rule ends in a tool that fails.
Origin: generalizes setup-ts-quality-stack (v1, TypeScript only).

`SKILL` below is this skill's folder. Run every command from the target repo root.

## Requirements

git >= 2.30, bash >= 3.2, python3 >= 3.9 (detect.py only). Per stack: the toolchain in its reference.
gitleaks 8.30.1 locally is optional (CI installs it). No environment variables or secrets.
Self-test of the kit scripts: `bash SKILL/tests/selftest.sh`.

## Rules

| Rule | Check |
| --- | --- |
| Merge into existing config; keep stricter existing settings | git diff shows no removed rule or flag |
| Keep the repo's existing tool when it covers a gate | detect.py "tools" lists it; the gate calls it |
| Pin exact versions from the stack reference | no ^, ~, latest or unpinned go/cargo install |
| A gate that fails on legacy code gets a ratchet (baseline, allowlist, scoped path), never removal | check.sh fast passes with the gate present |
| Opt-in layers are proposed, not installed, until the owner agrees | plan lists them as "propose" |
| Rerun converges: no duplicate hooks, gates, CI jobs or doc blocks | second run of steps 3-8 leaves git diff empty |

## 1. Detect

```bash
python3 SKILL/scripts/detect.py . > /tmp/guardrails-plan.json
```

Read `stacks`, `migrations`, `existing` and `layers`. Layer ids, triggers and hand-offs:
[references/layers.md](references/layers.md). For each stack load only its reference:
[typescript](references/typescript.md), [python](references/python.md), [go](references/go.md),
[rust](references/rust.md). An entry in `unsupported` follows [adding-a-stack](references/adding-a-stack.md).

**Done when:** every layer has adopt, skip or propose with the reason from the plan, and every stack
root has its reference open.

## 2. Plan

Write the plan as a table (layer, decision, reason, tools) in your reply or the PR description.
`existing.guardrails_version` set means this is an audit: list what is missing or drifted and fill only that.
Continue with adopt layers; ask the owner about propose layers once, with the trigger evidence.

**Done when:** the table exists and propose layers are waiting on the owner.

## 3. Install the kit

```bash
bash SKILL/scripts/install.sh SKILL .
```

It copies hygiene.sh, check.sh, probe.sh and size-ratchet.sh into .guardrails/ (overwritten on upgrade)
and seeds config, gates and size-allowlist (never overwritten).

**Done when:** .guardrails/VERSION equals this skill's version.

## 4. L1 commit hygiene

1. In .guardrails/config set `migrations` to the plan's `migrations` (space-separated). Add one
   `format_check.<stack>` + `format_glob.<stack>` pair per stack from its reference, unless the existing hook
   runner already format-checks staged files. Add generated or vendored paths to `size_ignore`.
2. Legacy files over the budget (`existing.files_over_22000_bytes` > 0): `bash .guardrails/size-ratchet.sh`.
   Files in `existing.tracked_forbidden` go in the report for the owner: removing a tracked file and
   rotating what it held is the owner's call. Until then the hook blocks any change to them.
3. Wire the hook through the runner in `existing.hook_runner`. Skip if `existing.hygiene_wired` is true.

| hook_runner | Action |
| --- | --- |
| lefthook | add the command from templates/hooks/lefthook.yml to lefthook.yml |
| pre-commit (or prek) | append templates/hooks/pre-commit-config.yaml's local hook |
| husky | append templates/hooks/husky-pre-commit to .husky/pre-commit |
| custom | add `bash .guardrails/hygiene.sh` to the existing pre-commit hook |
| none | install lefthook 2.3.2 (stack reference), copy templates/hooks/lefthook.yml, run lefthook install |

**Done when:** `bash .guardrails/hygiene.sh` exits 0 on a clean index and the runner config references it once.

## 5. L2-L5 gates

For each stack root, in the order of its reference table:

1. Install the missing pinned tools with the stack's package manager. Keep existing equivalents.
2. Merge the config templates from templates/configs/<stack>/ that apply to adopted layers.
3. Copy the needed lines of templates/gates/<stack>.gates into .guardrails/gates. Prefix
   `cd <root> && ` for stacks outside the repo root, suffix names with the root when two stacks share
   a gate name, drop lines for skipped layers, and skip names already present.
4. L5b adopted and no property test exists: add the stack's property library and one property test of
   the most invariant-rich pure function (round-trip, idempotence, conservation), through its public API.
5. Format every file this skill wrote with the repo's formatter.
6. Run `bash .guardrails/check.sh fast`. Fix config or add a ratchet until it passes. Run
   `bash .guardrails/check.sh full` where services are available; record gates that need services.

**Done when:** check.sh fast passes and `check.sh --list` shows one gate per adopted L2-L5 row.

## 6. Hand-offs for L5a journeys, L5c, L6, L7

Only for layers the owner approved or the plan adopted. Delegate; do not reimplement.

- L5a journeys with evidence: pstack create-verification-skill.
- L6: pstack create-formal-verification-skill for the strongest property; TLA+ results read with statechart.
- L5c: one model-based test with the stack's tool (layers.md hand-off table) on the module with the most state signals.
- L7: the "Runtime invariants" section of CODING_STANDARDS.md plus a boundary parser
  (zod/effect Schema, pydantic, serde) where the plan found a service boundary.

**Done when:** each approved hand-off produced its artifact, or the reason it could not is recorded.

## 7. L8 CI gate

GitHub: copy templates/ci/github/guardrails.yml to .github/workflows/ unless a workflow already runs
.guardrails/check.sh. Delete toolchain blocks the repo never needs. Add guardrails-scheduled.yml only when
L5d was approved. Other CI systems: run the same four commands: check.sh install, hygiene.sh --range
<base>, check.sh full, and check.sh scheduled on a schedule. Mark the guardrails job as required in branch
protection (owner action; list it in the report).

**Done when:** the workflow exists once and, if actionlint is available, `actionlint` passes on it.

## 8. L9 judgment and feedback

1. CODING_STANDARDS.md: create from templates/CODING_STANDARDS.md, or merge its sections into the
   existing file. Delete any rule a gate now enforces. Fill "Project-specific".
2. AGENTS.md (CLAUDE.md if that is the agent file): replace the block between the setup-guardrails
   markers with templates/AGENTS-guardrails.md, then write one table row per gate.
3. Record the review hand-offs: pstack interrogate for risky diffs, pstack correct when a mistake repeats.

**Done when:** no rule appears both in CODING_STANDARDS.md and in a gate, and the AGENTS block has one row per gate.

## 9. Prove it bites

```bash
bash .guardrails/probe.sh --gates
```

The probe works in a throwaway clone: it commits through the real hook and expects a staged .env, an
oversized file and an edit to a committed migration to be blocked, and .env.example, a new migration and a
small file to pass. Then it runs check.sh fast. For each new L2-L3 gate, also add one scratch violation
(an unused export, a forbidden import, a lint error), watch its gate fail naming the rule, and revert.

**Done when:** probe.sh exits 0, each new gate was seen failing once, the scratch changes are reverted,
and a second run of install.sh prints "nothing changed".

## Report

Plan table, files changed, gates with pass/fail, probe output, layers awaiting the owner, and owner
actions (branch protection, secrets for integration services).
