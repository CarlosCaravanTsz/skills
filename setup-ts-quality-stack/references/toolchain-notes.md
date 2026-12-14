# Toolchain notes (verified against source, Dec 2026)

Pinned set used by the scaffold: Bun 1.4.5, Node 24 (CI, Node-hosted tooling), TypeScript 7.0.2, Effect 4.2.1,
Vitest 5.1.1, fast-check 4.11.0, Stryker 10.1.1, oxlint 1.97.0, oxfmt 0.80.0, dependency-cruiser 18.9.0,
knip 6.48.0, Turborepo 2.11.13, Next 16.4.6, React 19.3.1. Bump them together and rerun the acceptance
checks in SKILL.md step 9.

## TypeScript 7 (native)

- The stable package ships the native compiler as `tsc`. `tsgo` was only the `@typescript/native-preview` name.
- There is no JS compiler API. Anything that does `import("typescript")` and calls the old API breaks:
  - dependency-cruiser: use `parser: "swc"`, `tsPreCompilationDeps: false`, and do not set `options.tsConfig`.
  - Stryker: `checkers: []`, and `"tsconfig.json"` in `ignorePatterns` (its TSConfigPreprocessor calls
    `ts.parseConfigFileTextToJson`).
- `types` defaults to `[]`: every workspace tsconfig must list the globals it uses (`["bun"]`, `["node"]`).
- `module: "preserve"` implies bundler resolution; `verbatimModuleSyntax` implies `isolatedModules`.

## dependency-cruiser

- How an edge is typed (`src/extract/resolve/determine-dependency-types.mjs`): a relative specifier is
  `local`; a tsconfig `paths` alias is `aliased-tsconfig` + `local`; a bare workspace name that resolves outside
  node_modules is `undetermined` with `combinedDependencies: false`, `aliased-workspace` with `true`.
  `workspace-imports-by-package-name` relies on exactly this.
- `aliased-workspace` needs the root manifest's `workspaces` as an ARRAY: `merge-manifests.mjs` concatenates
  it, so the object form (`{ packages, catalog }`) breaks detection. Put Bun's `catalog` at the top level.
- `$1`/`$2` in `to.path(Not)` come from groups in `from.path`. Every group referenced must always match:
  an optional alternation like `^(packages/([^/]+)/|apps/)` leaves `$2` empty for `apps/`.

## Bun

- `[install] exact = true` affects versions written by `bun add`. `linker = "isolated"` gives each workspace
  only what it declares, so every workspace declares its own devDependencies (`"vitest": "catalog:"`).
- Text `bun.lock` is the default since Bun 1.2. Retrofit repos may still have `bun.lockb`; detect both.

## Turborepo

- Internal packages export TS source and have no build. A `transit` task (`dependsOn: ["^transit"]`, no
  script anywhere) makes `typecheck`, `test:unit` and `build` re-run when a dependency's source changes.
- The lockfile and root package.json are already in the global hash; do not list them in `globalDependencies`.
- A workspace `turbo.json` uses `extends: ["//"]`. Its arrays REPLACE the root ones unless they start with
  `"$TURBO_EXTENDS$"`.

## Effect 4 (stable 4.2.x)

- `Either` is gone: use `Result`. Secrets: `Config.Redacted("KEY")` (PascalCase constructors:
  `Config.String`, `Config.Port`, ...). `Config.redacted` was v3 / the effect-smol beta.
- Pure modules allowed in `packages/core` are listed in the oxlint override; IO subpaths (`effect/http`,
  `effect/sql`, `effect/process`, ...) and `@effect/*` platform packages are blocked there.

## Stryker under the isolated linker

- Config lives in the package (`packages/core/stryker.config.mjs`) and runs from there, so the sandbox links
  that package's own `node_modules`.
- If the test runner cannot resolve the package's self-reference (`@org/core` from its own tests) inside the
  sandbox, do NOT add a hand-written alias to `src/`. Generate `resolve.alias` in `vitest.mutation.config.ts`
  from the package's own `exports` map, so `exports` stays the single source of truth.

## knip

- It accepts dependencies declared in an ancestor manifest, so it cannot prove each workspace declares its
  own workspace dependencies. `scripts/check-workspace-deps.mjs` does that.
- `includeEntryExports` + `includeSubpathExports` report unused exports of private packages' entry points.

## oxlint

- `options.typeAware: true` in `.oxlintrc.json` (oxlint ≥1.9x) plus `--type-aware` in the script. Without
  it, type-aware rules (`no-floating-promises`, `switch-exhaustiveness-check`, ...) are silently skipped.

## Effect lint

The scaffold pairs TypeScript `7.0.2`, Oxlint `1.97.0`, `oxlint-tsgolint` `7.0.2009` and `@effect/tsgo` `0.77.1`.
`@oxlint/plugins` must equal the Oxlint version. `@effect/tsgo` 0.78.0 is out and adds one rule (`empty-schema-struct-in-tool`) with the same matrix; 1.1.0 stays on 0.77.1.
When updating one pin, check the matrix for the chosen `@effect/tsgo` release and rerun the consumer probes.
[Supported versions](https://github.com/Effect-TS/tsgo#supported-package-versions)

`lint` runs the existing Oxlint command, then `lint:effect`. The latter checks the exact installed TypeScript
version against `@effect/tsgo`, then runs the official Oxlint wrapper, which validates Oxlint and
`oxlint-tsgolint`. The wrapper uses packaged binaries and leaves `node_modules` untouched. On Linux the
packaged Oxlint integration requires glibc. [Official wrapper](https://github.com/Effect-TS/tsgo#run-the-patched-tools-without-patching)

Only the Effect pass loads the official recommended preset. Its errors block `lint`, while its warnings are
advisory and appear once even if the baseline lint uses `--deny-warnings`. In retrofit, keep that flag on
the original command. Keep Effect diagnostics out of `typecheck` and any existing editor integration by
setting `diagnostics: false` on the Effect language service plugin if present. Replace older Effect lint
invocations with this pass so rules have a single emitter. [Official Oxlint setup](https://github.com/Effect-TS/tsgo/blob/main/docs/README.md)

To promote a warning, review its actual reports in the intended scope and record a representative finding.
Set its specific `effecttsgo/<rule>` to `"error"` in `.oxlintrc.effect.json` under `rules` or a narrow override.
Verify that the finding now fails `lint` and a legitimate example still passes. The other warnings stay advisory.

### Adopted Effect rules

The rule list, scopes, Effect UI settings, rules not adopted and the enforcer map are in
[effect-rules.md](./effect-rules.md). Plugin facts:

| Plugin | Source | Pin |
| --- | --- | --- |
| `anti-slop`, `anti-slop-effect` | Vendored in `tools/oxlint/anti-slop/` from K-Mistele/anti-slop `82550e3` (MIT) | `UPSTREAM.sha256` |
| `effect` | `oxlint-plugin-effect` (cevr) | `0.32.4` |
| `enfect` | `@enfect/oxlint` | `0.11.0` |

- Plugin files are TypeScript. Oxlint loads them through Node type stripping: Node ≥22.18 for local runs and CI.
- `jsPlugins` are set per override, with explicit `name` and `specifier`. Paths are relative to the config file.
- `tools/` is in `ignorePatterns` (lint, Effect lint), `.oxfmtrc.json` (`tools/oxlint`) and `knip.json`, so vendored
  files stay byte-identical to upstream.
- Check the vendored copy: `cd tools/oxlint/anti-slop && sha256sum -c UPSTREAM.sha256`.
- Probes for each rule: [effect-rules.md](./effect-rules.md#prove-each-rule).

### Consumer probes

In an installed consumer, add each probe independently to a TypeScript source file with the corresponding
imports and remove it after the check.

| Probe | Expected behavior |
| --- | --- |
| `Effect.log("forgotten")` as a standalone expression | `lint` fails with `effecttsgo/floating-effect`. |
| `export const preview = Effect.succeed(undefined)` | `lint` succeeds and emits `effecttsgo/effect-succeed-with-undefined` once. `typecheck` succeeds without that diagnostic. |
| `console.log("probe")` in scaffold API source, or a known violation of an existing retrofit rule | `lint` fails with the baseline rule. |
| `Effect.retry(fetchData, Schedule.spaced("1 second"))` in `apps/api/src` | `lint` fails with `anti-slop-effect(no-unbounded-retry)`. With `{ schedule, times: 3 }` it passes. |
| `document.getElementById("root")!` in `apps/*/src/main.ts` | `lint` passes. The same line in another file fails `typescript(no-non-null-assertion)`. |

From this skill repository, run `node --test setup-ts-quality-stack/tests/effect-lint.test.mjs` with the pinned
Bun and Node versions. The suite installs a temporary consumer and exercises its public commands: the vendored
hash check, all 17 bad probes in `tests/fixtures/effect-rules/bad/`, the compliant server file, and the Effect UI
fixture in `tests/fixtures/effect-ui/` (lint, typecheck, unit tests, knip).
