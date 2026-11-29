import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, before, test } from "node:test"

const templates = new URL("../templates/", import.meta.url)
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

test("consumer lint requires bounded retry policies in API production code", () => {
  const unbounded = `import { Effect, Schedule } from "effect"
export const fetchWithRetry = Effect.retry(Effect.fail("Unavailable"), Schedule.spaced("1 second"))
`
  withProbe(apiProbe, unbounded, () => {
    const { status, output } = run("bun", ["run", "lint"])
    assert.match(output, /error effect\(noUnboundedRetry\)/)
    assert.notEqual(status, 0)
  })
  withProbe("apps/api/test/effect-lint-probe.ts", unbounded, () => {
    assert.doesNotMatch(succeeds("bun", ["run", "lint"]), /noUnboundedRetry/)
  })
  const bounded = `import { Effect, Schedule } from "effect"
export const fetchWithRetry = Effect.retry(Effect.fail("Unavailable"), { schedule: Schedule.spaced("1 second"), times: 3 })
`
  withProbe(apiProbe, bounded, () => {
    assert.doesNotMatch(succeeds("bun", ["run", "lint"]), /noUnboundedRetry/)
  })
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
