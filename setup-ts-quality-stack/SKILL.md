---
name: setup-ts-quality-stack
description: Scaffold a new Bun + Turborepo TypeScript monorepo (apps/web, apps/api, packages/core, packages/ui) or retrofit an existing repo with the TypeScript-first quality stack. Includes oxfmt, type-aware oxlint, dependency-cruiser deep-module boundaries (package.json#exports as public API, SWC for TS 7), knip, a 5.5k-token file-size guard, staged-content git hooks, Vitest property and Stryker mutation testing, Turbo caching, CI, and a judgement-only CODING_STANDARDS.md. User-invoked.
disable-model-invocation: true
metadata:
  version: 1.1.0
---

# Setup TypeScript Quality Stack

Leave the repo with a pipeline where every mechanical rule is enforced by a tool, and `CODING_STANDARDS.md` holds
only judgement. Target stack: Bun, Turborepo, TypeScript 7, Effect 4, oxlint/oxfmt, Vitest (optionally Next.js).

**Guiding rule (from `uncomplect`):** put each convention on the highest rung that can hold it: a **type/API**
that makes the mistake unwritable, then a **resolver/lint/boundary rule**, then a **written rule**. Keep one
paved path per concern. For deep-module vocabulary (module, interface, depth, seam, adapter), consult
`codebase-design`. Tool quirks and the pinned versions are in
[references/toolchain-notes.md](./references/toolchain-notes.md). Read it before changing any pin.

## 1. Inspect the repository and pick a mode

- **Greenfield**: no `package.json` and no source yet. Scaffold (step 2), then continue from step 4.
- **Retrofit**: an existing project. Skip step 2. Install (step 3) and **merge, never overwrite** (step 4).

For retrofit, determine:

- **Package manager & lockfile**: `bun.lock` or `bun.lockb` → bun, `pnpm-lock.yaml` → pnpm, `yarn.lock` → yarn,
  else npm. Break ties with `package.json#packageManager` and existing CI. Use the detected runner everywhere
  below (`bun run` / `pnpm run` / ...). Set `LOCKFILE` in the commit hook if the lockfile uses a custom path.
- **Topology**: workspace monorepo (`apps/*` + `packages/*`, derived from the real workspace manifests, so keep
  any existing nesting) vs. single app with `src/packages/<name>/`.
- **Stack features**: Effect, Next.js/React, Tailwind v4 stylesheet path, SQL migrations dir, the pure package
  that gets the `core` purity rules and Stryker.
- **Vendor / generated paths**: copied UI libraries, build output, public worker bundles.
- **Existing configs**: `.dependency-cruiser.*` / `dependency-cruiser.config.*`, `.oxlintrc.json`,
  `.oxfmtrc.json`, `knip.json`, hooks, CI workflows, `package.json` scripts.

**Done when:** mode, package manager, topology, features, ignore paths and existing configs are known.

## 2. Greenfield: scaffold the monorepo

Copy [`templates/scaffold/`](./templates/scaffold/) to the repo root, **including dotfiles** (`.agents/`,
`.github/`, `.gitignore`, `.node-version`, `.env.example`). Replace the `@org` scope everywhere (package names, imports,
oxfmt `internalPattern`, oxlint `@org/**`, `transpilePackages`). Then copy into the repo:

| Template | Destination |
| --- | --- |
| `oxfmtrc.json`, `oxlintrc.json` | `.oxfmtrc.json`, `.oxlintrc.json` |
| `oxlintrc.effect.json`, `lint-effect.mjs` | `.oxlintrc.effect.json`, `scripts/lint-effect.mjs` |
| `anti-slop/` (whole folder, with `LICENSE`, `ATTRIBUTION.md`, `UPSTREAM.sha256`) | `tools/oxlint/anti-slop/` |
| `dependency-cruiser.workspaces.cjs` | `.dependency-cruiser.cjs` |
| `knip.json` | `knip.json` |
| `check-file-size.mjs`, `check-workspace-deps.mjs`, `staged-files.mjs`, `check-quality.mjs` | `scripts/` |
| `review-ready.mjs`, `review-scope.mjs` | `scripts/` |
| `pre-commit`, `pre-push` | `.githooks/` |
| `stryker.config.mjs`, `vitest.mutation.config.ts` | `packages/core/` |
| `packages-README.md` | `packages/README.md` |
| `CODING_STANDARDS.md` | `CODING_STANDARDS.md` |

What the scaffold gives you, so you don't re-derive it:

- **Pins**: `packageManager: "bun@x.y.z"`, exact versions in a **top-level `catalog`** (not inside
  `workspaces`, which must stay an array for dependency-cruiser), and each workspace declares its own deps as
  `"catalog:"` / `"workspace:*"`. This matters because `bunfig.toml` uses `linker = "isolated"`, so nothing is
  hoisted.
- **`bunfig.toml`**: `exact = true`, isolated linker, and `[test] root` pointed at a missing folder so `bun test`
  cannot run the Vitest suites.
- **`tsconfig.base.json`**: strict TS 7 rules. Each workspace sets `include`, `lib`, JSX and an **explicit
  `types`**. `exactOptionalPropertyTypes` may be turned off only in `apps/web` / `packages/ui`.
- **`turbo.json`**: a `transit` node, so `typecheck`, `test:unit` and `build` re-run when a source-only
  (just-in-time) package changes. `apps/web/turbo.json` extends the root to add `.next` outputs and `NEXT_PUBLIC_*` env.
- **Internal packages are just-in-time**: `exports` points at `.ts` source. `apps/api` runs on Bun, and
  `apps/web` lists them in `transpilePackages`.
- **Copy-me deep module**: `packages/core` (`src/index.ts` delegates to `src/lib/`; `test/*.test.ts` and
  `test/*.prop.test.ts` import only `@org/core`), with a real consumer in `apps/api` (decodes at the boundary
  with `effect/Schema`, config with `effect/Config` + `Config.Redacted`).

Initialize Git if needed and make the hooks executable. Run `bun install` to generate `bun.lock`. After
step 4, run `bun run fmt` once with the consumer's configuration, then stage the scaffold and lockfile together.

**Done when:** `bun install` succeeds and `bun run typecheck` passes on the untouched scaffold.

## 3. Retrofit: install devDependencies

With the detected package manager, at the root: `oxfmt`, `oxlint`, `oxlint-tsgolint`, `dependency-cruiser`,
`@swc/core`, `knip` (+ `turbo` for workspace repos). In the pure package (or the root of a single-app repo):
`vitest`, `fast-check`, `@stryker-mutator/core`, `@stryker-mutator/vitest-runner`. Under an isolated linker,
declare test tooling in **each** workspace that uses it.

For TS + Effect, install `typescript`, `@effect/tsgo`, `oxlint` and `oxlint-tsgolint` at the root as a compatible
set. Use the scaffold pins or verify the installed versions. Use the same TypeScript version in the root and
workspaces. For the adopted Effect rules, also install `oxlint-plugin-effect`, `@enfect/oxlint` and `@oxlint/plugins` at the lint
root. `@oxlint/plugins` must equal the `oxlint` version. The vendored plugin files need Node ≥22.18.
Match the workspaces' Effect version under an isolated linker.
[Effect compatibility matrix](https://github.com/Effect-TS/tsgo#supported-package-versions)

**Done when:** every dependency is declared where it is used.

## 4. Configure formatting, linting, boundaries and dead code

Adapt from [`templates/`](./templates/). In retrofit, **merge** into existing files: keep their format, merge
rules by `name`, keep the repo's stricter settings, and report every conflict and effective change to the user.

1. **`.oxfmtrc.json`**: set `sortImports.internalPattern`; drop `sortTailwindcss` if there is no Tailwind.
2. **`.oxlintrc.json`**: keep `options.typeAware: true` and run `oxlint --type-aware`. Drop the
   `react`/`jsx-a11y`/`nextjs` plugins without React. Point the purity override at the real pure package. Add
   vendor paths to `ignorePatterns`.
   - For TS + Effect, copy `.oxlintrc.effect.json` and `scripts/lint-effect.mjs` from the templates. Align the
     Effect config's source exclusions with the consumer's generated and vendor paths. Add `lint:effect` as
     `node scripts/lint-effect.mjs`. In retrofit, append the consumer's `run lint:effect` command to its
     existing `lint` using `&&`, preserving existing rules, CLI flags and warning thresholds. Keep ordinary
     `tsc` in `typecheck`. If the Effect editor plugin is configured, set its `diagnostics` option to `false`.
   - Copy `templates/anti-slop/` to `tools/oxlint/anti-slop/`. Keep it byte-identical: verify with
     `sha256sum -c UPSTREAM.sha256` there. Add `tools/` to the ignore lists of lint and Effect lint,
     `tools/oxlint` to the formatter ignore and `tools/oxlint/**` to knip.
   - The Effect override in `.oxlintrc.json` enables 14 rules at error for `apps/*/src` and `packages/*/src`
     (tests excluded). Set its `files` to the consumer's real production paths. List the consumer's runtime
     entrypoints in the second override. Rule list, Effect UI settings and rules not adopted:
     [references/effect-rules.md](./references/effect-rules.md). Prove a valid case and a blocked case for
     every rule with the probes in `tests/fixtures/effect-rules/`.
   - For an Effect UI app, silence `effecttsgo/experimental-api-usage` with the override in
     `references/effect-rules.md#effect-ui`.
   - The adopted Effect rules replace `effect/noUnboundedRetry`. Remove it from a retrofit config.
   - Run the Effect probes with `lint` and `typecheck`. Review advisory findings before promoting a rule.
     [Effect lint and consumer probes](./references/toolchain-notes.md#effect-lint)
3. **`.dependency-cruiser.cjs`**: use `dependency-cruiser.workspaces.cjs` for monorepos, or
   `dependency-cruiser.src-packages.cjs` (set `PACKAGES_ROOT`) for single-app repos.
   - Block 1 (interface rules) is generic: do not edit it.
   - Edit only block 2 (layering). Examples are in [references/layering-examples.md](./references/layering-examples.md).
   - Keep `parser: "swc"`, `tsPreCompilationDeps: false`, `combinedDependencies: false` and no `tsConfig` option.
     If an existing config has a different parser, switch it and tell the user (TS 7 has no compiler API).
4. **`knip.json`**: real workspaces, explicit `entry` for apps without a framework plugin,
   `includeEntryExports` / `includeSubpathExports` for private packages. Check that `turbo`,
   `oxlint-tsgolint` and `@swc/core` are not reported as unused.
5. **Scripts** (root `package.json`): `fmt`, `fmt:check`, `lint`, `lint:boundaries` (depcruise, then
   `-T json | node scripts/check-workspace-deps.mjs`), `lint:size`, `lint:deadcode`, `typecheck`, `test:unit`,
   `test:integration`, `test:mutate`.
   - `check:fast:run` runs fmt:check → lint → lint:boundaries → lint:size → lint:deadcode → typecheck → test:unit.
     In a retrofit, incorporate existing fast checks and keep the current test commands and runner.
   - `check:fast` runs `node scripts/check-quality.mjs <package-manager> check:fast:run`.
   - `check` runs `node scripts/check-quality.mjs <package-manager> check:fast:run test:integration`.
     Keep existing full checks in the appropriate phase. If the project has no integration suite, use
     `check:fast` for reviews and adapt the CI integration job to the remaining applicable jobs.
   - For GitHub, `review:ready` runs `node scripts/review-ready.mjs <package-manager>` and accepts
     `fast` or `full` with an optional PR number or URL and `--reviewer <login>`. Install both review
     scripts. For other review systems, integrate the selected check and published revision check
     into the consumer's existing review entry point.
   - Install `prepare` from the scaffold only when setting up `.githooks`. In a retrofit, keep the
     existing `prepare` script and hook installer, and add the new commit checks to the existing hook.
   - Do not add tsconfig path aliases: workspaces import each other by package name only.

**Done when:** every config exists, matches the repo's real paths, and `check:fast` runs end to end.

## 5. Make every package a deep module

The public API of a package is its explicit `package.json#exports` (no `"./*"`). Every target is a root file of
`src/`, and there may be several small entry points (`index.ts`, `client.ts`, `server.ts`) instead of a barrel.
Everything in a `src/` subfolder is private. Packages are flat. Three mechanisms enforce this together:

- Another workspace may be imported **only by package name**: `workspace-imports-by-package-name` rejects
  relative paths and tsconfig aliases.
- `scripts/check-workspace-deps.mjs` requires each such import to be declared in the importer's **own**
  `package.json`. knip cannot do this, because it accepts ancestor manifests.
- The resolver honours `exports`, so a non-exported subpath fails `not-to-unresolvable`. `entrypoint-boundary`
  backs it up by path depth.

Package tests import their own package by name (`@org/core`), not `../src`. In retrofit, convert one existing
seam into this shape, or add a `packages/example/` only when the repo has no packages yet. Write
`packages/README.md` (≤40 lines, from `templates/packages-README.md`) at the real packages root.

**Done when:** each package exposes `exports`, its tests import it by name, and `lint:boundaries` passes.

## 6. File-size guard and git hooks

1. `scripts/check-file-size.mjs` (`chmod +x`): adapt `IGNORED_PREFIXES`. If legacy files exceed 22,000 bytes
   (~5,500 tokens), record their exact sizes in `scripts/file-size-allowlist.json` as a ratchet.
2. Call `node scripts/staged-files.mjs` from the executable commit hook. In a retrofit, add it to the
   existing hook and preserve its checks. It reads the **staged blobs** and configuration from the index:
   - blocked files: `.env` and `.env.*` except `.env.example`, build output, `(^|/).stryker-tmp/`;
   - a lockfile staged without any `package.json` change;
   - the token budget;
   - `oxfmt --check` with the formatter configuration and local config dependencies from the index.
     If the consumer's formatter command explicitly passes a config with `-c`, set `OXFMT_CONFIG`
     to the same indexed path in the hook.

   Set `MIGRATIONS_DIR` for a non-default forward-only migrations directory, or set it to an empty string
   to disable that guard. The default guards `supabase/migrations`.
3. A branch push can share work in progress. Remove the old template's `check:fast` pre-push call during
   adoption and keep any project-specific hook behavior. The greenfield hook prints a reminder.
4. Use the verification map to identify integration impact, including indirect effects. In the GitHub
   scaffold, push the clean commit, open a draft and run `bun run review:ready <fast|full>`. The command
   checks the published head and allows `fast` only for changes classified as documentary without
   `ci:integration`. Choose `full` if the map calls for integration. Pass `--reviewer <login>` to request
   or re-request a GitHub review after the checks pass, including for later corrections.
5. Successful local phases are reusable for the same worktree files, runner and dependency installation.
   Changes to source, configuration, manifests, lockfiles, installed files or linked workspace output
   invalidate the result. Installs with links whose targets cannot be tracked run checks each time. Use
   `QUALITY_CHECK_FRESH=1` if an ignored input or external service changed. When a local phase runs, it
   bypasses Turbo's task cache because that cache does not fingerprint installed files. Keep custom Turbo
   commands from overriding this setting inside the local phases. Direct Turbo commands and CI retain their
   configured cache behavior. CI does not use the wrapper's local cache.
6. In greenfield, `chmod +x .githooks/* scripts/*.mjs`, then run `prepare`. In a retrofit, use the
   existing install command and keep its configured hooks path.

**Done when:** a commit goes through the configured hook and a push can share unfinished work.

## 7. Advanced testing and CI

1. **Vitest is the scaffold runner.** File suffixes: `*.test.ts` (unit), `*.prop.test.ts` (properties),
   `*.int.test.ts` (integration). Integration tests are excluded from `test:unit` and from mutation runs.
   A retrofit keeps its existing tests and runners reachable through the project commands.
2. **Property tests**: at least one `*.prop.test.ts` with `fast-check` (or `effect/Arbitrary`) per pure package,
   on algebraic or state-machine invariants of the **public** behaviour.
3. **Stryker** lives in the pure package (`packages/core/stryker.config.mjs` + `vitest.mutation.config.ts`,
   `test:mutate` workspace script).
   - The config is `packageManager: "npm"` (the schema has no bun), `checkers: []`, and `"tsconfig.json"` in
     `ignorePatterns`. The mutation run is tsconfig-independent by design: read the header of the template.
   - In a retrofit with a hoisted `node_modules`, a root config is fine.
4. **Postgres/Supabase**: add real-schema invariant tests (RLS on, least-privilege grants, no float money).
5. **CI** (`templates/scaffold/.github/workflows/`): `ci.yml` runs `check:fast` against the PR merge commit.
   On a draft, apply the `ci:integration` label to request integration and build early. On a ready PR,
   opening, marking ready, and updating run integration and build when applicable. The scaffold treats
   README files, root CHANGELOG and CONTRIBUTING, and prose under `docs/` as documentary changes.
   Adapt `scripts/review-scope.mjs` if the project builds or tests those files. The local review command
   and CI use the same classification. Use the stable `merge-gate` check
   for ready PRs. It reports failure when any applicable job fails and success when a documentary PR
   passes its applicable checks. Keep the workflow eligible for every PR so every ready PR reports this result.
   In a retrofit, preserve existing CI jobs and include their applicable results in the gate.
   Keep mutation on its weekly schedule or manual dispatch (`mutation.yml`), outside the merge gate.

**Done when:** a draft, a labeled draft, a PR opened ready, a draft marked ready, an updated ready PR,
and a documentary PR report the expected jobs. Observe an applicable failure at `merge-gate`.

## 8. Standards and context pointers

1. Copy `templates/CODING_STANDARDS.md` and fill in its project-specific Database & Security section.
   - Zero mechanical rules: anything automatable moves to tooling. Effect items that a rule now holds are in the
     enforcer map of [references/effect-rules.md](./references/effect-rules.md#enforcer-map).
   - The template already carries the `uncomplect` judgement rules: behaviour defined once, pure core, deletability, retries, lifecycle.
2. In `CLAUDE.md` if it exists (else `AGENTS.md`, creating it), add one-line pointers:
   - `CODING_STANDARDS.md`;
   - `packages/README.md` ("Packages are deep modules: read it before adding or importing one");
   - the `uncomplect` / `codebase-design` skills for design reviews ("design it twice").

**Done when:** both files exist and the agent-instructions file links to them.

## 8a. Generate project-local verification

1. Copy [the verification map template](./templates/VERIFICATION_MAP.md) to `VERIFICATION_MAP.md` in the
   consumer, or add these sections to its existing map. Link the map from the project's agent instructions.
2. Run pstack's [`create-verification-skill`](https://github.com/cursor/plugins/tree/main/pstack/skills/create-verification-skill)
   for the project's public surfaces. If the host has no pstack command, apply the upstream
   [generator instructions](https://raw.githubusercontent.com/cursor/plugins/main/pstack/skills/create-verification-skill/SKILL.md)
   in the current session and write the generated skill under the consumer's agent skill directory. Reuse the
   project's commands, harnesses and fixtures. Give each generated skill exact launch, doctor, drive, evidence
   and cleanup instructions for isolated test data. Use a distinct name for functional journeys when a
   formal skill already uses the application name (for example, `verify-allocation-journeys`).
   For web journeys, have the generated skill follow the map's PR screenshot publishing instructions.
3. Add the generated feature entries to the map by reference. Record the behavior and its supporting code,
   including shared packages, contracts, configuration and data used by the outcome. In greenfield use the
   [scaffold's generated allocation journey skill](./templates/scaffold/.agents/skills/verify-allocation-journeys/SKILL.md)
   and [launch recipes](./templates/scaffold/README.md#verification-journeys) as a starting point.
   For retrofit, map existing verification and preserve its tests and reviewer settings.
4. Follow the generated instructions end to end on each adopted surface. In web, drive the public journey
   with Playwright, assert the observable outcome and inspect the screenshot or short video from that run.
   For an HTTP API, exercise a running instance with a client such as `curl`. Install Playwright and browser
   binaries only where a web journey needs them. Record the expected and observed results and confirm the
   artifacts remain accessible after cleanup.
5. Promote a journey protecting a durable regression to a repeatable assertion using the consumer's test
   setup. Give it isolated fixtures, cleanup and a failing result on regression. For the scaffold's HTTP
   example, run `bun run test:integration` locally and in the applicable CI job.

Before requesting review, use the map to explain the journeys selected for the diff, including indirect
impact. For non-trivial changes, send the diff, check results and evidence to the reviewers configured by the
consumer. Use the map's handoff to refresh affected evidence and repeat review after blocking findings or
substantial corrections.

**Done when:** the consumer has a maintained map, at least one proven journey for each adopted surface with
artifacts accessible after teardown, and a way to package the diff and evidence for its configured reviewers.

## 9. Prove every check bites (on a clean checkout)

A gate you have never seen fail is not a gate. Run each probe, watch it fail **with the named rule**, revert it,
and watch it pass. The skill is finished only when all of them have been observed.

1. **Install and build**: `install --frozen-lockfile`, then `check:fast` passes, then `build` passes for every app.
2. **Boundaries**: `lint:boundaries` reports more than one module per workspace (proves SWC parsed TS). Then:
   - `import … from "@org/core"` in `apps/api` **passes**; the same file imported by a relative path fails
     `workspace-imports-by-package-name`;
   - remove `@org/core` from `apps/api/package.json`: `check-workspace-deps` fails;
   - a test importing `../src/lib/…` fails `tests-through-entrypoints`;
   - importing an unexported subpath (`@org/core/lib/x`) fails `not-to-unresolvable`;
   - an `import type` into another package's `src/lib/` fails `entrypoint-boundary`;
   - a runtime cycle fails `no-circular`;
   - a layering breach (`packages/core` importing `@org/ui`) fails its layering rule.
   - Effect rules: copy each `tests/fixtures/effect-rules/bad/*.ts` into `apps/api/src/`. `lint` (or `lint:effect` for
     `tag-dispatch`, `catch-if-tag`, `run-inside-effect`) must fail with the rule named in
     [references/effect-rules.md](./references/effect-rules.md). `good/server.ts` must pass. Delete each probe.
3. **Size**: an oversized scratch file fails `lint:size` with the deep-module guidance. Delete it.
4. **Turbo cache**: run `typecheck`, `test:unit` and `build`, then edit only `packages/core/src`. The `apps/api`
   tasks must be cache **misses**.
5. **Stryker smoke**: from `packages/core`, run `stryker run --incremental false`.
   - `tsconfig.json` is absent from the sandbox.
   - A test importing `@org/core` kills a specific, named mutant of `core`.
6. **pre-commit**:
   - a partially staged file is judged by its staged content in both directions: invalid index with a
     valid worktree must fail, and a valid index with an invalid worktree must pass;
   - a staged `.env` is blocked and `.env.example` is allowed;
   - `bun.lock` staged alone is blocked.
7. **Push and review**: push an unfinished branch to a test remote. Verify that `check:fast` can pass
   without integration, that `check` reuses a successful fast phase and runs integration, and that a
   source or lockfile correction invalidates the result. In a retrofit, observe the existing tests in those commands.

**Done when:** every probe above was observed failing for the right reason, every temporary change is reverted,
and `check:fast` passes cleanly.

## Formal verification of high-impact guarantees

Read the consumer's verification map for every change. Select every invariant whose implementation, callers,
runtime assumptions, or verification changed, including indirect effects of the diff. Add an entry when the
change introduces a new high-impact guarantee. Record the selection and rationale in the PR.

For a new entry, invoke pstack's
[`/create-formal-verification-skill`](https://github.com/cursor/plugins/tree/main/pstack/skills/create-formal-verification-skill)
in the consumer, naming the guarantee and its code. Where pstack is unavailable as a plugin, follow the
[generator's SKILL.md](https://raw.githubusercontent.com/cursor/plugins/main/pstack/skills/create-formal-verification-skill/SKILL.md)
as an agent workflow. Choose a verification tool for the property and keep the generated skill and a versioned
verification command in the project. Link the skill from the map's formal verification section. Record the
property, code paths and symbols, assumptions and bounds, and the code revision at which they were checked.

For greenfield, the scaffold includes [the allocation invariant](./templates/scaffold/docs/formal-verification.md#allocation-conservation)
and its [project-local skill](./templates/scaffold/.agents/skills/verify-allocation/SKILL.md).
Follow them with the installed consumer and use its first verified commit as the sync revision. For retrofit,
generate a skill for the consumer's own guarantee and link it from its map.

Run the documented command before review. For a new invariant, change the real implementation in a scratch copy
to violate the guarantee, confirm that the same command fails with a relevant counterexample, then restore the
implementation and rerun. Attach the revision, command, expected and observed results, and mutation diff to the
review evidence. After later implementation or assumption changes, review correspondence with the code, rerun
the applicable check and refresh the evidence. Use pstack's
[`/maintain-formal-verification-skill`](https://github.com/cursor/plugins/tree/main/pstack/skills/maintain-formal-verification-skill)
when changes landed without that review.
