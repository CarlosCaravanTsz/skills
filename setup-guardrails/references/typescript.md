# TypeScript / JavaScript (Node, Bun)

Pins verified 2026-12-09 on npm. Requires Node >= 22.12 (dependency-cruiser 18, vitest 5, Stryker 10).

| Gate | Default tool | Version | Keep instead when present |
| --- | --- | --- | --- |
| hooks | lefthook | 2.3.2 | husky 9, simple-git-hooks, pre-commit |
| format | oxfmt | 0.82.0 | prettier 3.10.2, @biomejs/biome 2.6.10, dprint |
| lint | oxlint + oxlint-tsgolint (type-aware) | 1.97.0 / 7.0.2009 | eslint 10.16.0 + typescript-eslint 8.75.0, biome |
| typecheck | typescript (tsc --noEmit) | 7.0.2 | - |
| dead code | knip | 6.55.0 | - (ts-prune is unmaintained: replace) |
| boundaries | dependency-cruiser + @swc/core | 18.9.1 / 1.16.30 | eslint-plugin-boundaries |
| unit/property | vitest + fast-check (+ @fast-check/vitest) | 5.1.2 / 4.11.0 / 0.6.2 | jest, bun:test (fast-check works in both) |
| model-based | fast-check fc.commands, or @xstate/graph paths | 4.11.0 | - |
| mutation | @stryker-mutator/core + vitest-runner | 10.1.1 | - |
| e2e | @playwright/test | 1.65.2 | cypress |
| audit | package manager audit | built in | - |

## Package managers

| PM | Frozen install | Exec prefix | Audit |
| --- | --- | --- | --- |
| npm | npm ci | npx --no-install | npm audit --audit-level=high --omit=dev |
| pnpm | pnpm install --frozen-lockfile | pnpm exec | pnpm audit --audit-level high --prod |
| yarn (berry) | yarn install --immutable | yarn | yarn npm audit --severity high --environment production |
| bun | bun install --frozen-lockfile | bunx | bun audit --audit-level=high |

Install dev tools with the PM's exact flag: npm i -D -E, pnpm add -D -E, yarn add -D -E, bun add -d --exact.

## Configs

| File | Template | Notes |
| --- | --- | --- |
| .oxlintrc.json | configs/typescript/oxlintrc.json | add "react", "jsx-a11y", "nextjs" plugins only when used |
| knip.json | configs/typescript/knip.json | library: "entry" = the source files behind package.json exports (exports often point at dist). Private packages/apps: add includeEntryExports. Monorepo: add "workspaces" |
| .dependency-cruiser.cjs | dependency-cruiser.basic.cjs (app without packages/), dependency-cruiser.single-app.cjs (src/packages/, set PACKAGES_ROOT) or dependency-cruiser.workspaces.cjs | TS <= 6 with paths aliases: add tsConfig; TS 7: no tsConfig |
| scripts/check-workspace-deps.mjs | configs/typescript/check-workspace-deps.mjs | monorepo only; gate: depcruise ... -T json \| node scripts/check-workspace-deps.mjs |
| stryker.config.mjs | configs/typescript/stryker.config.mjs | in the package with pure logic |
| tsconfig | edit in place | strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes, noImplicitOverride |

hygiene format check: format_check.ts = npx --no-install oxfmt --check (or prettier --check / biome format),
format_glob.ts = *.ts *.tsx *.js *.mjs *.cjs *.json *.md *.css.

## Gotchas

- TypeScript 7 has no JS compiler API. Tools that import "typescript" (dependency-cruiser with tsConfig,
  Stryker's TS checker) break: use the template options. Check typescript-eslint's supported TypeScript range before keeping eslint on TS 7.
- oxlint type-aware rules are skipped silently without options.typeAware and --type-aware.
- knip accepts dependencies declared in an ancestor manifest; check-workspace-deps.mjs closes that gap.
- pnpm >= 10 skips dependency postinstall scripts: run `pnpm exec lefthook install` once and add
  `"prepare": "lefthook install"` if the repo has no prepare script.
- Bun workspaces with linker "isolated" need each workspace to declare its own dev tools.
- Bun/Turborepo monorepo scaffolding (catalog pins, turbo transit task, Effect lint) is the v1 skill
  setup-ts-quality-stack; use it for greenfield Bun + Turbo repos.
