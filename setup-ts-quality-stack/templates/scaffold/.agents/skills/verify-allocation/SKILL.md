---
name: verify-allocation
description: Check conservation of cents when Allocation, allocate, largestRemainder, or their input and arithmetic assumptions change.
disable-model-invocation: true
---

# Verify allocation conservation

ALLOC-001 requires `allocate` to return one nonnegative, whole-cent part per weight, with all parts summing
to the requested cents. A failure can lose or invent money.

- `packages/core/src/index.ts` supplies the public `Allocation` schema and `allocate` entry point. The checker
  decodes the inputs with the schema and calls the export through the core package name.
- `packages/core/src/lib/largest-remainder.ts` computes the shares, floors and bonus cents. The checker reads
  the returned parts. Its expected total is the input total, independent of the rounding algorithm.
- `packages/core/verification/allocation.mjs` enumerates 0–100 cents and all ordered vectors of 1–4 weights
  in 0–4. This bounded check uses small integer inputs and covers 78,780 allocations. Larger inputs, fairness,
  tie ordering and HTTP behavior are outside its scope.

Run the following command from the consumer root after installing the pinned dependencies.

```sh
bun run --cwd packages/core verify:allocation
```

Expect exit code 0 and `ALLOC-001: checked all 78780 allocations.` If there is a counterexample, compare its
input, parts and sum with the public contract. If decoding fails, compare the schema with the enumerated domain.
Report a regression if a valid case fails. For an intended contract change, update the coverage and evidence,
then repeat the [implementation sensitivity check](../../../docs/formal-verification.md#reproduce-the-sensitivity-check).

The synced allocation implementation is from commit `2c2d9858cefc9cb01a899e48ede502413030f612` in the skills
repository. In the installed project, use its first verified commit, and advance that revision after reviewing
the implementation and assumptions, running the check, and recording the result in the PR.
