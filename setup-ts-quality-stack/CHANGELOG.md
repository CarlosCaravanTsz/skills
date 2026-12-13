# Changelog

Versioning: `metadata.version` in `SKILL.md`. Minor bump for new rules and pin bumps in a scaffold that consumers
copy once. Major bump when a step or template changes how an existing consumer must run it.

## 1.1.0

### Added

- 14 Effect lint rules at error for production code (`apps/*/src`, `packages/*/src`, tests excluded). List and
  reasons: [references/effect-rules.md](./references/effect-rules.md).
  - Vendored from K-Mistele/anti-slop `82550e3` (MIT): `no-unbounded-retry`, `require-cause-when-narrowing`,
    `throw-in-effect-gen`, `no-ordie-in-service-construction`, `no-service-parameters`, `prefer-yield-service`,
    `no-reprovide-ambient-service`. Files in `templates/anti-slop/` with LICENSE, ATTRIBUTION.md and UPSTREAM.sha256.
  - From `oxlint-plugin-effect`: `noSilentCatchAll`, `noEagerAcquire`, `noUnboundedConcurrency`,
    `noPerCallCacheConstruction`, `noRunCollectOnUnboundedStream`.
  - From `@enfect/oxlint`: `effect-run-in-body`, `prefer-redacted-config`.
- `effecttsgo/catch-all-tag-dispatch-to-catch-tag`, `catch-if-tag-to-catch-tag`, `run-effect-inside-effect` promoted to error.
- Entrypoint override: `enfect/effect-run-in-body` and `typescript/no-non-null-assertion` off in
  `apps/*/src/main.{ts,tsx}`, `apps/*/src/worker.ts`, `apps/*/src/bin/**`.
- `references/effect-rules.md`: rules, scopes, Effect UI settings, rules not adopted, enforcer map.
- Tests: Effect UI fixture, 17 bad probes, compliant server file, hash check of the vendored files.

### Changed

- `anti-slop-effect/no-unbounded-retry` replaces `effect/noUnboundedRetry`. Scope widens from `apps/api/src` to all production code.
- Pins: effect 4.1.5 → 4.2.1, `@effect/tsgo` 0.74.1 → 0.77.1, oxlint 1.95.0 → 1.97.0. New: `@enfect/oxlint` 0.11.0, `@oxlint/plugins` 1.97.0.
- `CODING_STANDARDS.md`: dropped items that now have an enforcer; the mapping is in `references/effect-rules.md`.
- `tools/` added to the lint, Effect lint, formatter and knip ignores.

### Upgrade an existing consumer

1. Copy `templates/anti-slop/` to `tools/oxlint/anti-slop/`; run `sha256sum -c UPSTREAM.sha256` there.
2. Install the pins above (`@oxlint/plugins` equal to `oxlint`). Node ≥22.18.
3. Replace the Effect override in `.oxlintrc.json` and the `rules` in `.oxlintrc.effect.json` with the templates', adapting paths.
4. Run `lint`. Fix or suppress each new error with a reviewed reason, then run the probes in SKILL.md step 9.

## 1.0.0

Initial version (no version marker in the file).
