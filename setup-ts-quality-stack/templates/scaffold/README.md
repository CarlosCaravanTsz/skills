# <project>

Bun + Turborepo monorepo. TypeScript 7, Effect 4, oxlint/oxfmt, dependency-cruiser, knip, Vitest, Stryker.

## Layout

```
apps/       deployable units (web: Next.js, api: Bun HTTP). Each owns its package.json, tsconfig, .env.example.
packages/   shared deep modules. Public API = package.json#exports. See packages/README.md.
```

Deleting a workspace folder deletes everything it owns; `typecheck`, `lint:boundaries` and `knip` then name
every remaining usage.

## Commands

| Command | What it does |
| --- | --- |
| `bun install` | Install (isolated linker; versions pinned in the root `catalog`). |
| `bun run dev` | Run every app in watch mode. |
| `bun run check:fast` | Format, lint, boundaries, size, dead code, typecheck, and unit tests. |
| `bun run check` | `check:fast` plus integration tests (`*.int.test.ts`). |
| `bun run test:mutate` | Stryker mutation testing on the pure packages (non-blocking in CI). |

## Commits and review

- Commit runs format, size, and guards on the staged content. Push whenever you want to share progress.
- Before requesting review, run `bun run check:fast` for docs or changes without integration impact.
  Run `bun run check` whenever integration applies. Rerun the applicable command after a correction.
- Successful local checks can be reused for the same worktree content and dependency installation.
  Run `QUALITY_CHECK_FRESH=1 bun run check` after changes to ignored inputs or external services.
- Draft PRs run the fast gate. Add the `ci:integration` label to run integration and build on a draft.
  CI tests the merge commit for ready PRs and reports the required `merge-gate` result.

## Paved path (one way to do each thing)

- Package manager: Bun, one committed `bun.lock`, `bun install --frozen-lockfile` in CI.
- Versions: exact, declared once in the root `catalog`, referenced as `"catalog:"` by each workspace.
- Format: oxfmt. Lint: oxlint (type-aware). Boundaries: dependency-cruiser. Dead code: knip.
- `bun run lint` runs the baseline lint and `lint:effect`. Official Effect errors block and warnings are advisory.
  Promote an observed warning by setting that rule to `error` in `.oxlintrc.effect.json`.
- Tests: Vitest only (`bun test` is disabled on purpose). Unit `*.test.ts`, properties `*.prop.test.ts`,
  integration `*.int.test.ts`.
- Env: each app's `.env.example` is its contract; config is decoded at startup with `effect/Config`.

Judgement rules that tooling cannot enforce live in [CODING_STANDARDS.md](./CODING_STANDARDS.md).

## Verification journeys

Use [the project verification map](./VERIFICATION_MAP.md) to select journeys affected by the diff. These
examples use public entry points and fixed allocation inputs. Run them from an installed consumer at the
commit you want to verify. Check that `git status --short` is empty before recording the revision.
Choose unused local ports if the defaults below are occupied.

Create an evidence directory outside the checkout. On a disposable machine, set
`VERIFICATION_EVIDENCE_ROOT` to persistent storage or transfer the directory to a durable review location
before closing the machine.

```sh
revision=$(git rev-parse HEAD)
evidence_root=${VERIFICATION_EVIDENCE_ROOT:-${XDG_STATE_HOME:-$HOME/.local/state}/ts-verification}
mkdir -p "$evidence_root/$revision"
evidence=$(mktemp -d "$evidence_root/$revision/allocation.XXXXXXXX")
printf '%s\n' "$revision" > "$evidence/revision.txt"
```

### Web allocation

Start the web app in a dedicated terminal with
`bun run --cwd apps/web dev --hostname 127.0.0.1 --port 43158`. Wait for Next.js to report readiness
at that address. In the evidence terminal, install Chromium for this journey and open the page through
Playwright. The screenshot command waits for the exact visible result before capturing it.

```sh
bunx --package playwright@1.65.1 playwright install chromium
bunx --package playwright@1.65.1 playwright screenshot --timeout 15000 \
  --wait-for-selector 'text="100 cents in three parts: 34 / 33 / 33"' \
  http://127.0.0.1:43158/ "$evidence/web-allocation.png"
```

Open the PNG and confirm that the allocation is visible. Record the tested revision, the expected and
observed text, and the PNG location in the handoff. Stop the launched web server with Ctrl-C in its
terminal, then open the retained PNG again.

### HTTP allocation

Start the API in a dedicated terminal with
`PORT=43157 API_TOKEN=local-fixture bun run --cwd apps/api start`. Wait for the `api listening` log
with port `43157`. Send the fixture through the public endpoint in the evidence terminal.

```sh
printf '%s\n' '{"totalCents":100,"weights":[1,1,1]}' > "$evidence/api-request.json"
curl --fail-with-body --silent --show-error --max-time 10 \
  --header 'content-type: application/json' --data-binary "@$evidence/api-request.json" \
  --output "$evidence/api-response.json" --write-out '%{http_code}\n' \
  http://127.0.0.1:43157/allocate > "$evidence/api-status.txt"
```

Verify that the status is `200` and the parsed JSON is `{"parts":[34,33,33]}`. Record the result with
the revision, route and artifact locations. Stop the launched API with Ctrl-C in its terminal and check
the result files still open. This journey uses Bun and an HTTP client.

The published behavior is also asserted in
[`apps/api/test/allocate.int.test.ts`](./apps/api/test/allocate.int.test.ts), which issues a real request
against a loopback listener. Run it with `bun run test:integration` in the applicable CI job.
