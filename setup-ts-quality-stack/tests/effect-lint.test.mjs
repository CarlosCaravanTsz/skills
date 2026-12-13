import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, before, test } from "node:test"

const templates = new URL("../templates/", import.meta.url)
const fixtures = new URL("./fixtures/", import.meta.url)
const consumer = mkdtempSync(join(tmpdir(), "ts-quality-effect-"))
const apiProbe = "apps/api/src/effect-lint-probe.ts"
const advisoryProbe =
  'import { Effect } from "effect"\nexport const preview = Effect.succeed(undefined)\n'

function run(command, args) {
  const { status, stdout, stderr, error } = spawnSync(command, args, {
    cwd: consumer,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1", TURBO_TELEMETRY_DISABLED: "1" },
    timeout: 120_000,
  })
  if (error) throw error
  return { status, output: stdout + stderr }
}

function succeeds(command, args) {
  const result = run(command, args)
  assert.equal(result.status, 0, result.output)
  return result.output
}

function withProbe(path, source, check) {
  const file = join(consumer, path)
  writeFileSync(file, source, { flag: "wx" })
  try {
    check()
  } finally {
    rmSync(file)
  }
}

function withJsonChange(path, update, check) {
  const file = join(consumer, path)
  const original = readFileSync(file, "utf8")
  const config = JSON.parse(original)
  update(config)
  writeFileSync(file, JSON.stringify(config))
  try {
    check()
  } finally {
    writeFileSync(file, original)
  }
}

function withToolVersion(section, name, version, check) {
  try {
    withJsonChange(
      "package.json",
      (manifest) => {
        manifest[section][name] = version
      },
      () => {
        succeeds("bun", ["install"])
        check()
      },
    )
  } finally {
    succeeds("bun", ["install"])
  }
}

before(() => {
  cpSync(new URL("scaffold/", templates), consumer, { recursive: true })
  cpSync(new URL("oxlintrc.json", templates), join(consumer, ".oxlintrc.json"))
  cpSync(new URL("oxlintrc.effect.json", templates), join(consumer, ".oxlintrc.effect.json"))
  cpSync(new URL("oxfmtrc.json", templates), join(consumer, ".oxfmtrc.json"))
  cpSync(new URL("knip.json", templates), join(consumer, "knip.json"))
  cpSync(new URL("anti-slop/", templates), join(consumer, "tools/oxlint/anti-slop"), {
    recursive: true,
  })
  cpSync(new URL("effect-ui/", fixtures), join(consumer, "apps/ui"), { recursive: true })
  const knip = JSON.parse(readFileSync(join(consumer, "knip.json"), "utf8"))
  knip.workspaces["apps/ui"] = { entry: ["src/main.ts"] }
  writeFileSync(join(consumer, "knip.json"), JSON.stringify(knip))
  mkdirSync(join(consumer, "scripts"), { recursive: true })
  cpSync(new URL("lint-effect.mjs", templates), join(consumer, "scripts/lint-effect.mjs"))
  succeeds("git", ["init", "--quiet"])
  succeeds("bun", ["install"])
})
after(() => rmSync(consumer, { recursive: true, force: true }))

test("consumer lint blocks an Effect whose result is discarded", () => {
  withProbe(apiProbe, 'import { Effect } from "effect"\nEffect.log("forgotten")\n', () => {
    const { status, output } = run("bun", ["run", "lint"])
    assert.match(output, /error effecttsgo\(floating-effect\)/)
    assert.notEqual(status, 0)
  })
})

test("consumer lint reports an official warning once and typecheck accepts the same source", () => {
  withProbe(apiProbe, advisoryProbe, () => {
    const lint = succeeds("bun", ["run", "lint"])
    assert.equal(
      [...lint.matchAll(/warning effecttsgo\(effect-succeed-with-undefined\)/g)].length,
      1,
      lint,
    )
    const typecheck = succeeds("bun", ["run", "typecheck"])
    assert.doesNotMatch(typecheck, /effect-succeed-with-undefined|TS377162/)
  })
})

test("consumer lint keeps existing blocking rules", () => {
  withProbe(apiProbe, 'console.log("existing failure")\n', () => {
    const { status, output } = run("bun", ["run", "lint"])
    assert.match(output, /error eslint\(no-console\)/)
    assert.notEqual(status, 0)
    assert.doesNotMatch(succeeds("bun", ["run", "lint:effect"]), /no-console/)
  })
})

test("retrofit lint preserves an existing deny-warnings policy and reports Effect advice separately", () => {
  withJsonChange(
    "package.json",
    (manifest) => {
      manifest.scripts.lint = "oxlint --type-aware --deny-warnings apps/api && bun run lint:effect"
    },
    () => {
      withJsonChange(
        ".oxlintrc.json",
        (config) => {
          config.rules["no-console"] = "warn"
        },
        () => {
          withProbe(apiProbe, advisoryProbe, () => {
            const output = succeeds("bun", ["run", "lint"])
            assert.equal(
              [...output.matchAll(/warning effecttsgo\(effect-succeed-with-undefined\)/g)].length,
              1,
              output,
            )
          })
          withProbe(apiProbe, 'console.log("existing warning")\n', () => {
            const { status, output } = run("bun", ["run", "lint"])
            assert.match(output, /warning eslint\(no-console\)/)
            assert.notEqual(status, 0)
          })
        },
      )
    },
  )
})

test("consumer can promote an observed Effect warning through its rule config", () => {
  withJsonChange(
    ".oxlintrc.effect.json",
    (config) => {
      config.rules = { "effecttsgo/effect-succeed-with-undefined": "error" }
    },
    () => {
      withProbe(apiProbe, advisoryProbe, () => {
        const { status, output } = run("bun", ["run", "lint"])
        assert.match(output, /error effecttsgo\(effect-succeed-with-undefined\)/)
        assert.notEqual(status, 0)
      })
      withProbe(
        apiProbe,
        'import { Effect } from "effect"\nexport const preview = Effect.undefined\n',
        () => {
          assert.doesNotMatch(succeeds("bun", ["run", "lint"]), /effect-succeed-with-undefined/)
        },
      )
    },
  )
})

const fixture = (path) => readFileSync(new URL(path, fixtures), "utf8")

test("vendored anti-slop sources match the pinned upstream hashes", () => {
  const dir = new URL("anti-slop/", templates)
  const listed = readFileSync(new URL("UPSTREAM.sha256", dir), "utf8").trim().split("\n")
  assert.equal(listed.length, 9)
  for (const line of listed) {
    const [hash, path] = line.split(/\s+/)
    const actual = createHash("sha256").update(readFileSync(new URL(path, dir))).digest("hex")
    assert.equal(actual, hash, path)
  }
})

test("Effect UI idioms and compliant server code pass lint, typecheck and unit tests", () => {
  withProbe("apps/api/src/server-good.ts", fixture("effect-rules/good/server.ts"), () => {
    const lint = succeeds("bun", ["run", "lint"])
    assert.doesNotMatch(lint, /error (anti-slop|anti-slop-effect|effect|enfect|effecttsgo)\(/)
    succeeds("bun", ["run", "typecheck"])
    succeeds("bun", ["run", "test:unit"])
  })
})

test("knip reports nothing for the Effect UI fixture", () => {
  const { output } = run("bun", ["run", "lint:deadcode"])
  assert.doesNotMatch(output, /apps\/ui|ui-app/)
})

test("Effect UI experimental APIs warn by default and stay quiet with the documented override", () => {
  assert.match(succeeds("bun", ["run", "lint"]), /warning effecttsgo\(experimental-api-usage\)/)
  withJsonChange(
    ".oxlintrc.effect.json",
    (config) => {
      config.overrides = [
        { files: ["apps/ui/**"], rules: { "effecttsgo/experimental-api-usage": "off" } },
      ]
    },
    () => {
      assert.doesNotMatch(succeeds("bun", ["run", "lint"]), /experimental-api-usage/)
    },
  )
})

const adoptedRules = [
  ["unbounded-retry", "lint", /error anti-slop-effect\(no-unbounded-retry\)/],
  ["missing-cause", "lint", /error anti-slop-effect\(require-cause-when-narrowing\)/],
  ["throw-in-gen", "lint", /error anti-slop-effect\(throw-in-effect-gen\)/],
  ["ordie-in-service", "lint", /error anti-slop-effect\(no-ordie-in-service-construction\)/],
  ["service-parameter", "lint", /error anti-slop-effect\(no-service-parameters\)/],
  ["context-roundtrip", "lint", /error anti-slop-effect\(prefer-yield-service\)/],
  ["reprovide-ambient", "lint", /error anti-slop\(no-reprovide-ambient-service\)/],
  ["silent-catch-all", "lint", /error effect\(noSilentCatchAll\)/],
  ["eager-acquire", "lint", /error effect\(noEagerAcquire\)/],
  ["unbounded-concurrency", "lint", /error effect\(noUnboundedConcurrency\)/],
  ["per-call-cache", "lint", /error effect\(noPerCallCacheConstruction\)/],
  ["collect-unbounded-stream", "lint", /error effect\(noRunCollectOnUnboundedStream\)/],
  ["run-in-body", "lint", /error enfect\(effect-run-in-body\)/],
  ["plain-secret", "lint", /error enfect\(prefer-redacted-config\)/],
  ["tag-dispatch", "lint:effect", /error effecttsgo\(catch-all-tag-dispatch-to-catch-tag\)/],
  ["catch-if-tag", "lint:effect", /error effecttsgo\(catch-if-tag-to-catch-tag\)/],
  ["run-inside-effect", "lint:effect", /error effecttsgo\(run-effect-inside-effect\)/],
]

for (const [name, script, expected] of adoptedRules) {
  test(`adopted rule blocks its bad case: ${name}`, () => {
    const source = fixture(`effect-rules/bad/${name}.ts`)
    withProbe(`apps/api/src/probe-${name}.ts`, source, () => {
      const { status, output } = run("bun", ["run", script])
      assert.match(output, expected)
      assert.notEqual(status, 0)
    })
    // The same source passes where the rules do not apply: tests and fixtures.
    if (script === "lint") {
      withProbe(`apps/api/test/probe-${name}.ts`, source, () => {
        assert.doesNotMatch(succeeds("bun", ["run", "lint"]), expected)
      })
    }
  })
}

test("unbounded retry is blocked in worker code, and Schedule.upTo counts as a bound", () => {
  mkdirSync(join(consumer, "apps/worker/src"), { recursive: true })
  const bad = fixture("effect-rules/bad/unbounded-retry.ts")
  withProbe("apps/worker/src/probe.ts", bad, () => {
    const { status, output } = run("bun", ["run", "lint"])
    assert.match(output, /error anti-slop-effect\(no-unbounded-retry\)/)
    assert.notEqual(status, 0)
  })
  const bounded = `import { Effect, Schedule } from "effect"
declare const fetchData: Effect.Effect<string, "Unavailable">
export const withRetry = fetchData.pipe(
  Effect.retry(Schedule.spaced("1 second").pipe(Schedule.upTo({ times: 3 }))),
)
export const withTimes = Effect.retry(fetchData, { schedule: Schedule.spaced("1 second"), times: 3 })
`
  withProbe("apps/worker/src/bounded.ts", bounded, () => {
    assert.doesNotMatch(succeeds("bun", ["run", "lint"]), /no-unbounded-retry|noUnboundedRetry/)
  })
  rmSync(join(consumer, "apps/worker"), { recursive: true, force: true })
})

test("runtime entrypoints may run effects and colocated tests are not production code", () => {
  const entry = fixture("effect-rules/bad/run-in-body.ts")
  withProbe("apps/api/src/worker.ts", entry, () => {
    assert.doesNotMatch(succeeds("bun", ["run", "lint"]), /effect-run-in-body/)
  })
  withProbe("apps/api/src/colocated.test.ts", entry, () => {
    assert.doesNotMatch(succeeds("bun", ["run", "lint"]), /effect-run-in-body/)
  })
})

test("non-null assertions are allowed only in runtime entrypoints", () => {
  mkdirSync(join(consumer, "apps/probe/src"), { recursive: true })
  const source = `export const root = document.getElementById("root")!\n`
  withProbe("apps/probe/src/main.ts", source, () => {
    assert.doesNotMatch(run("bun", ["run", "lint"]).output, /no-non-null-assertion/)
  })
  withProbe("apps/probe/src/elsewhere.ts", source, () => {
    assert.match(run("bun", ["run", "lint"]).output, /no-non-null-assertion/)
  })
  rmSync(join(consumer, "apps/probe"), { recursive: true, force: true })
})

test("the old community retry rule is no longer loaded", () => {
  const config = readFileSync(join(consumer, ".oxlintrc.json"), "utf8")
  assert.doesNotMatch(config, /noUnboundedRetry/)
})

test("consumer lint rejects an incompatible installed TypeScript version", () => {
  withToolVersion("catalog", "typescript", "6.0.3", () => {
    const { status, output } = run("bun", ["run", "lint"])
    assert.match(output, /tsc@6\.0\.3 is not supported by @effect\/tsgo/)
    assert.notEqual(status, 0)
  })
})

test("consumer lint rejects an incompatible installed type-aware engine", () => {
  withToolVersion("devDependencies", "oxlint-tsgolint", "7.0.2008", () => {
    const { status, output } = run("bun", ["run", "lint"])
    assert.match(output, /oxlint-tsgolint.*7\.0\.2008 is not supported by @effect\/tsgo/)
    assert.notEqual(status, 0)
  })
})

test("consumer lint rejects an incompatible installed Oxlint version", () => {
  withToolVersion("devDependencies", "oxlint", "1.92.0", () => {
    const { status, output } = run("bun", ["run", "lint"])
    assert.match(output, /oxlint.*1\.92\.0 is not supported by @effect\/tsgo/)
    assert.notEqual(status, 0)
  })
})
