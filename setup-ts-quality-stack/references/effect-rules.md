# Effect lint rules

Rules the scaffold enforces, why each exists, and how to prove each one bites. Pins and probes:
[toolchain-notes.md](./toolchain-notes.md#effect-lint).

## Where rules load

| Config | Pass | Scope |
| --- | --- | --- |
| `.oxlintrc.json` override 1 | `lint` | `apps/*/src/**` and `packages/*/src/**` (.ts, .tsx), excluding tests, `test/`, `tests/`, fixtures |
| `.oxlintrc.json` override 2 | `lint` | Entrypoints `apps/*/src/main.{ts,tsx}`, `apps/*/src/worker.ts`, `apps/*/src/bin/**`: `enfect/effect-run-in-body` and `typescript/no-non-null-assertion` off |
| `.oxlintrc.effect.json` `rules` | `lint:effect` | Whole repo except generated and vendor paths |

Narrow the first override's `files` to the directories the project expects to be production Effect code.
Keep `excludeFiles`: it is how tests stay exempt.

## Adopted rules (error)

| Rule | Plugin | Blocks |
| --- | --- | --- |
| `no-unbounded-retry` | `anti-slop-effect` | `Effect.retry`, `retryOrElse`, `Stream.retry`, `HttpClient.retryTransient` with no `times`, `Schedule.upTo`/`recurs` or other recognised bound. Replaces `effect/noUnboundedRetry` and covers all production code, not only `apps/api`. |
| `require-cause-when-narrowing` | `anti-slop-effect` | `mapError`, `catch`, `catchAll`, `catchCause`, `orElse` handlers that build a new error without keeping the original as `cause`. |
| `throw-in-effect-gen` | `anti-slop-effect` | `throw` inside `Effect.gen`, `Effect.fn`, `Effect.fnUntraced`, where it becomes a defect. Use `yield* Effect.fail(...)`. |
| `no-ordie-in-service-construction` | `anti-slop-effect` | `Effect.orDie` while building a service (make, static layers, `Layer.effect`/`unwrap` arguments) and `Layer.orDie` anywhere. |
| `no-service-parameters` | `anti-slop-effect` | Function parameters typed `Context.Context`, `ManagedRuntime`, `Layer`, or a `Context.Service` declared in the same file. |
| `prefer-yield-service` | `anti-slop-effect` | `yield* Effect.context()` results passed back to `Effect.provide`, `provideContext`, `Layer.provide` or `Layer.succeedContext`. |
| `no-reprovide-ambient-service` | `anti-slop` | Re-providing a service that was yielded directly from the surrounding environment. |
| `noSilentCatchAll` | `effect` (cevr) | A catch-all handler that erases every failure with `Effect.void`. Recover a typed failure or record the unexpected one first. |
| `noEagerAcquire` | `effect` (cevr) | `Effect.acquireRelease` whose resource is built before acquire runs (`Effect.succeed(handle)`). Build it inside acquire. |
| `noUnboundedConcurrency` | `effect` (cevr) | `concurrency: "unbounded"` on Effect collection operations. |
| `noPerCallCacheConstruction` | `effect` (cevr) | `Effect.cached*` and cache constructors called inside an Effect operation, creating new state per call. |
| `noRunCollectOnUnboundedStream` | `effect` (cevr) | `Stream.runCollect` on `fromQueue`, `fromPubSub`, `fromPubSubTake`, `repeat` with no terminating operation such as `take`. Does not know other infinite sources. |
| `effect-run-in-body` | `enfect` | `Effect.runSync`/`runPromise`/`runFork` outside entrypoints. Add other runtime edges (route handlers, test harness) to the entrypoint override. |
| `prefer-redacted-config` | `enfect` | `Config.String("API_KEY")` and similar secret-looking keys. Use `Config.Redacted`. `Config.NonEmptyString` needs `Config.schema(Schema.Redacted(...))`. |
| `catch-all-tag-dispatch-to-catch-tag` | `effecttsgo` | `catchAll` handlers that re-fail by switching on `_tag`. Use `catchTag`/`catchTags`. Promoted from warning. |
| `catch-if-tag-to-catch-tag` | `effecttsgo` | `catchIf` with a `_tag` equality or `Predicate.isTagged` test. Use `catchTag`. Promoted from warning. |
| `run-effect-inside-effect` | `effecttsgo` | `Effect.run*` inside Effect contexts. Use `Effect.run*With` or a Runtime. Promoted from warning. |

Plugin source: cevr `oxlint-plugin-effect` 0.32.4 and `@enfect/oxlint` 0.11.0 come from npm. `anti-slop` and
`anti-slop-effect` are vendored in `tools/oxlint/anti-slop/` ([ATTRIBUTION.md](../templates/anti-slop/ATTRIBUTION.md)).

## Effect UI

Effect UI (`effect/ui`, `effect/ui/html`, `effect/ui/kit`) is experimental in `effect` 4.2.x.

| Concern | Setting |
| --- | --- |
| `effecttsgo/experimental-api-usage` | Warning by default and advisory. Silence per UI app with an override in `.oxlintrc.effect.json`: `{ "files": ["apps/ui/**"], "rules": { "effecttsgo/experimental-api-usage": "off" } }` |
| `document.getElementById("root")!` in `src/main.ts` | Allowed. The entrypoint override turns `typescript/no-non-null-assertion` off there. Do not turn it off elsewhere. |
| `Layer.launch(...).pipe(Effect.runFork)` | Allowed in `src/main.ts` (`effect-run-in-body` off). |
| Colocated `src/*.test.ts` | Exempt from the adopted rules through `excludeFiles`. |

The fixture in `tests/fixtures/effect-ui/` covers these idioms (`$.send(ToastProvider, {...})`, `Context.Service`
with a static `layer`). `tests/effect-lint.test.mjs` runs it.

## Rules not adopted

Not enabled in 1.1.0. Each needs a probe in the consumer's scope before it becomes an error.

| Rule set | Reason |
| --- | --- |
| `anti-slop` rules outside the vendored set (Jev and diff-based rules) | Not in the approved set. Several depend on upstream's `mode: "changed"` wrapper, which needs git diff state. |
| Other `oxlint-plugin-effect` and `@enfect/oxlint` rules | Not in the approved set. Both plugins stay installed, so enabling one is a config change. |
| Other `effecttsgo` warnings | Advisory. Promote one at a time with a probe (see toolchain-notes). |
| `withModes` wrapper | The vendored `index.ts` registers rules directly and skips it. |

## Enforcer map

Judgement items that moved out of `CODING_STANDARDS.md` once a rule held them.

| Former standard | Enforcer |
| --- | --- |
| Retries need a bound | `anti-slop-effect/no-unbounded-retry` |
| No `throw` in effectful code | `anti-slop-effect/throw-in-effect-gen` |
| No `orDie` while building services | `anti-slop-effect/no-ordie-in-service-construction` |
| No `Effect.runPromise`/`runSync` in libraries or services | `enfect/effect-run-in-body`, `effecttsgo/run-effect-inside-effect` |
| Secrets are `Config.Redacted` | `enfect/prefer-redacted-config` |
| Acquire resources lazily inside `acquireRelease` | `effect/noEagerAcquire` |

## Prove each rule

Probe files are in `tests/fixtures/effect-rules/`: `bad/<name>.ts` must fail with the named rule, `good/server.ts`
must pass. In a consumer, copy a bad file into `apps/api/src/`, run `lint` (or `lint:effect` for the three
`effecttsgo` rules), confirm the rule name in the output, then delete it.
