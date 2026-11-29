# Formal verification

Select an invariant when a diff changes the covered implementation, an assumption, or the check itself. Review
callers and dependencies for indirect effects. Add an entry and generate a local verification skill when a
change introduces a new high-impact guarantee. Record the chosen invariants and the reason for each in the PR.

## Allocation conservation

**ALLOC-001.** An allocation returns one nonnegative, whole-cent part per input weight, and the parts sum to the
requested total. A violation can lose or invent money.

| Coverage | Where to look |
| --- | --- |
| Accepted input | [`Allocation`](../packages/core/src/index.ts) defines a nonnegative integer total and a nonempty list of nonnegative integer weights. The checker decodes each bounded input with this public Effect schema. |
| Allocation | [`allocate`](../packages/core/src/index.ts) calls [`largestRemainder`](../packages/core/src/lib/largest-remainder.ts). Floors are topped up by distributing the remaining cents, and all-zero weights are treated as equal weights. The checker observes the actual returned parts through the package export. |
| Callers | The API's [`POST /allocate`](../apps/api/src/app.ts) uses the same schema and allocation. Changes to how callers interpret cents, weights, or parts can change the assumptions. |
| Verification | [`verify-allocation`](../.agents/skills/verify-allocation/SKILL.md) runs the [exhaustive checker](../packages/core/verification/allocation.mjs). Review the bounds and oracle when the contract, schema, rounding, numeric representation, or runtime and dependencies change. |

**Scope.** Every total from 0 through 100 cents, every list length from 1 through 4, and every ordered vector
with weights from 0 through 4. That is 78,780 allocations. The bounds keep inputs and arithmetic in a small
range of JavaScript numbers. They include zero totals, zero weights, ties and remainders. Coverage is limited to
conservation and valid parts in this domain. Larger values, larger lists, fairness, tie ordering and HTTP transport
are outside the check.

### Run and record evidence

In an installed consumer, run from the repository root with Bun and dependencies pinned by `package.json` and
`bun.lock` (`bun install --frozen-lockfile` after the consumer creates the lockfile).

```sh
bun --version
git rev-parse HEAD
git status --short
bun run --cwd packages/core verify:allocation
```

Expected exit code 0 with `ALLOC-001: checked all 78780 allocations.` Record the revision and covered diff if
present, versions, command, scope, expected and observed result, and counterexample if any.

### Reproduce the sensitivity check

Use a clean scratch copy of the installed consumer with the sources committed.

1. Run `bun run --cwd packages/core verify:allocation` and confirm exit code 0.
2. In `packages/core/src/lib/largest-remainder.ts`, change `part + 1` to `part + 0` in the return expression.
   Save `git diff -- packages/core/src/lib/largest-remainder.ts` to include with the result.
3. Rerun the same command. Expect exit code 1 and
   `ALLOC-001: totalCents=1 weights=[0,0] parts=[0,0] sum=0`. The two zero weights split equally, both exact
   shares floor to zero, and the disabled bonus loses the remaining cent.
4. Run `git restore -- packages/core/src/lib/largest-remainder.ts` in the scratch copy and repeat the command.
   Expect exit code 0 with all 78,780 allocations checked.

The example observed those three outcomes with Bun 1.4.5 and Effect 4.1.5, using the scaffold's allocation
implementation at `2c2d9858cefc9cb01a899e48ede502413030f612` in the skills repository. In a new consumer, rerun
the check and record the consumer's verified commit in the local skill. Review the schema, exported entry point,
case enumeration, and output condition against the changed code before advancing that revision.
