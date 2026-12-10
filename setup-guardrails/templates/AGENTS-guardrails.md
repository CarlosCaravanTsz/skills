<!-- setup-guardrails:begin (keep one copy; rerunning the skill updates this block in place) -->
## Guardrails

Run `bash .guardrails/check.sh fast` before every commit and `full` before asking for review. CI runs
the same commands and is the merge gate. Judgment rules: CODING_STANDARDS.md.

| Rule | Enforced by |
| --- | --- |
| No secrets or env files committed | `.guardrails/hygiene.sh` (forbidden-file, secret-scan), CI |
| Files stay under the token budget | `.guardrails/hygiene.sh` (token-budget) |
| Merged migrations are never edited | `.guardrails/hygiene.sh` (forward-only-migration) |
| <!-- one row per gate in .guardrails/gates: rule -> gate name --> | |

When you correct the same mistake twice, encode it: add a gate, lint rule or type, then a row here.
<!-- setup-guardrails:end -->
