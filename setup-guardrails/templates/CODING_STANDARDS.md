# Coding standards

Judgment only. Every rule a tool can check lives in a tool; the table in AGENTS.md maps each rule to its
enforcer. Before adding a line here, try to encode it (type, lint rule, boundary rule, test, CI check).
If a rule below becomes checkable, move it to tooling and delete it here.

## Shape

- **Deep modules.** Small interface, large hidden implementation. Delete pass-through wrappers and
  utils dumps. When a file hits the token budget, extract a cohesive unit behind a narrow seam.
- **Behavior defined once.** A rule lives in one module with its inputs, outputs and failures as types.
  Routes, UI actions, CLI commands and jobs are thin adapters: parse, delegate, encode.
- **Optimize for deletion.** A unit owns its config, storage and tests; deleting its folder deletes all of it.
- **Design it twice** for consequential seams: compare two interfaces by caller burden before choosing.

## Types

- **Illegal states unrepresentable.** Tagged unions over boolean-plus-optional bags; exhaustive matches.
- **Refinement at the boundary.** Brand or newtype IDs and constrained scalars; construct them only
  through a parser. No casts to silence the checker.
- **Parse, don't validate.** Decode external input (HTTP, DB rows, env, files, queues) once at the edge
  and derive internal types from the schema. Trust internal types after that.

## Runtime invariants

- Assert invariants the type system cannot hold (sums balance, state transitions legal) at the point of
  mutation, and fail loudly. Expected failures are typed errors, not exceptions.
- Retry only idempotent operations, with a bound. Keep network calls out of database transactions.
- Log domain IDs and error tags; never secrets or personal data.

## Tests

- Test through the public interface; assert what users of the module observe.
- Prefer integration and end-to-end tests over unit tests of internals. Mock only at real system edges.
- Pure logic with invariants (round-trip, idempotence, conservation, ordering) gets a property test.
- A stateful module with legal/illegal transitions gets a model-based test against a simple reference model.

## Project-specific

<!-- Fill per repo: data rules (RLS, money as integers), security (authz checks), domain vocabulary. -->
