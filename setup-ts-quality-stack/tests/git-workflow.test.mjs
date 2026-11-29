import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  appendFileSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"

const templates = new URL("../templates/", import.meta.url)

function command(cwd, executable, ...args) {
  const env = { ...process.env }
  delete env.NODE_TEST_CONTEXT
  delete env.CI
  const result = spawnSync(executable, args, { cwd, env, encoding: "utf8" })
  if (result.error) throw result.error
  return { status: result.status, output: result.stdout + result.stderr }
}

function succeeds(result) {
  assert.equal(result.status, 0, result.output)
}

function repository(t) {
  const root = mkdtempSync(path.join(tmpdir(), "quality-git-"))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  succeeds(command(root, "git", "init", "-b", "main"))
  succeeds(command(root, "git", "config", "user.email", "test@example.com"))
  succeeds(command(root, "git", "config", "user.name", "Quality Tests"))
  return root
}

test("git push shares a work-in-progress commit even when check:fast fails", (t) => {
  const root = repository(t)
  const remote = path.join(root, "remote.git")
  const hooks = path.join(root, ".githooks")
  mkdirSync(hooks)
  copyFileSync(new URL("pre-push", templates), path.join(hooks, "pre-push"))
  succeeds(command(root, "chmod", "+x", ".githooks/pre-push"))
  succeeds(command(root, "git", "config", "core.hooksPath", ".githooks"))
  writeFileSync(path.join(root, "package.json"), '{"scripts":{"check:fast":"exit 1"}}\n')
  succeeds(command(root, "git", "add", "package.json"))
  succeeds(command(root, "git", "commit", "-m", "work in progress"))
  assert.equal(command(root, "bun", "run", "check:fast").status, 1)
  succeeds(command(root, "git", "init", "--bare", remote))
  succeeds(command(root, "git", "push", remote, "main"))
})

test("an npm retrofit reuses successful checks and reruns them when source or the lockfile changes", (t) => {
  const root = repository(t)
  const scaffold = JSON.parse(readFileSync(new URL("scaffold/package.json", templates), "utf8"))
  const scripts = {
    test: "node --test --test-reporter=tap existing.test.cjs",
    "test:integration": "node --test --test-reporter=tap existing-integration.test.cjs",
    "check:fast:run": "npm test",
    "check:fast": scaffold.scripts["check:fast"].replace(" bun ", " npm "),
    check: scaffold.scripts.check.replace(" bun ", " npm "),
  }
  const put = (file, contents) => writeFileSync(path.join(root, file), contents)
  mkdirSync(path.join(root, "scripts"))
  put("package.json", JSON.stringify({ name: "retrofit-consumer", scripts }))
  put(".gitignore", "node_modules/\n")
  put(
    "existing.test.cjs",
    `const { test } = require("node:test")
const assert = require("node:assert/strict")
const { mkdirSync } = require("node:fs")
mkdirSync("node_modules/.test-cache", { recursive: true })
test("existing unit proof", () => assert.equal(require("./source.cjs"), 42))
`,
  )
  put(
    "existing-integration.test.cjs",
    `const { test } = require("node:test")
const assert = require("node:assert/strict")
test("existing integration proof", () => assert.equal(require("./source.cjs"), 42))
`,
  )
  put("source.cjs", "module.exports = 42\n")
  succeeds(command(root, "npm", "install", "--package-lock-only", "--offline", "--ignore-scripts"))
  mkdirSync(path.join(root, "node_modules"))

  copyFileSync(
    new URL("check-quality.mjs", templates),
    path.join(root, "scripts/check-quality.mjs"),
  )
  const fast = command(root, "npm", "run", "check:fast")
  succeeds(fast)
  assert.match(fast.output, /existing unit proof/)
  assert.doesNotMatch(fast.output, /existing integration proof/)

  const full = command(root, "npm", "run", "check")
  succeeds(full)
  assert.doesNotMatch(full.output, /existing unit proof/)
  assert.match(full.output, /existing integration proof/)

  const repeated = command(root, "npm", "run", "check")
  succeeds(repeated)
  assert.doesNotMatch(repeated.output, /existing (unit|integration) proof/)

  put("source.cjs", "module.exports = 0\n")
  const failure = command(root, "npm", "run", "check")
  assert.notEqual(failure.status, 0)
  assert.match(failure.output, /not ok .* existing unit proof/)
  put("source.cjs", "module.exports = 40 + 2\n")
  const corrected = command(root, "npm", "run", "check")
  succeeds(corrected)
  assert.match(corrected.output, /existing unit proof/)
  assert.match(corrected.output, /existing integration proof/)

  appendFileSync(path.join(root, "package-lock.json"), "\n")
  const relocked = command(root, "npm", "run", "check")
  succeeds(relocked)
  assert.match(relocked.output, /existing unit proof/)
  assert.match(relocked.output, /existing integration proof/)

  appendFileSync(
    path.join(root, "existing-integration.test.cjs"),
    'test("integration regression", () => assert.fail("workflow must fail here"))\n',
  )
  for (let attempt = 0; attempt < 2; attempt++) {
    const failure = command(root, "npm", "run", "check")
    assert.notEqual(failure.status, 0)
    assert.match(failure.output, /not ok .* integration regression/)
    if (attempt === 1) assert.doesNotMatch(failure.output, /existing unit proof/)
  }
})

test("git commit checks the staged source and formatter configuration", (t) => {
  const root = repository(t)
  const scaffold = JSON.parse(readFileSync(new URL("scaffold/package.json", templates), "utf8"))
  const put = (file, contents) => writeFileSync(path.join(root, file), contents)
  mkdirSync(path.join(root, ".githooks"))
  mkdirSync(path.join(root, "scripts"))
  copyFileSync(new URL("pre-commit", templates), path.join(root, ".githooks/pre-commit"))
  for (const file of ["staged-files.mjs", "check-file-size.mjs"]) {
    copyFileSync(new URL(file, templates), path.join(root, "scripts", file))
  }
  succeeds(command(root, "chmod", "+x", ".githooks/pre-commit"))
  put(
    "package.json",
    JSON.stringify({
      scripts: { prepare: scaffold.scripts.prepare },
      devDependencies: { oxfmt: scaffold.devDependencies.oxfmt },
    }),
  )
  put(".gitignore", "node_modules/\n")
  put(".oxfmtrc.json", '{ "semi": false }\n')
  mkdirSync(path.join(root, "supabase/migrations"), { recursive: true })
  put("supabase/migrations/01 baseline.sql", "SELECT 1;\n")
  succeeds(command(root, "npm", "install", "--prefer-offline", "--fetch-retries=0"))
  succeeds(command(root, "npm", "exec", "--", "oxfmt", "."))
  succeeds(command(root, "git", "add", "."))
  succeeds(command(root, "git", "commit", "-m", "initial"))

  put("source.ts", "export const result={ok:true};\n")
  succeeds(command(root, "git", "add", "source.ts"))
  put("source.ts", "export const result = { ok: true }\n")
  const rejected = command(root, "git", "commit", "-m", "invalid staged source")
  assert.notEqual(rejected.status, 0)
  assert.match(rejected.output, /Staged content is not formatted/)

  succeeds(command(root, "git", "add", "source.ts"))
  put("source.ts", "export const result={ok:true};\n")
  put(".oxfmtrc.json", '{ "semi": true }\n')
  succeeds(command(root, "git", "commit", "-m", "valid staged source and config"))
  assert.equal(
    command(root, "git", "show", "HEAD:source.ts").output,
    "export const result = { ok: true }\n",
  )

  succeeds(command(root, "git", "restore", ".oxfmtrc.json"))
  put("source.ts", `export const result = "${"x".repeat(22_000)}"\n`)
  succeeds(command(root, "npm", "exec", "--", "oxfmt", "source.ts"))
  succeeds(command(root, "git", "add", "source.ts"))
  put("source.ts", "export const result = { ok: true }\n")
  put("scripts/file-size-allowlist.json", '{"source.ts": 24000}\n')
  const sizeChecker = readFileSync(path.join(root, "scripts/check-file-size.mjs"), "utf8")
  put("scripts/check-file-size.mjs", sizeChecker.replace("MAX_TOKENS = 5500", "MAX_TOKENS = 10000"))
  const tooLarge = command(root, "git", "commit", "-m", "oversized staged source")
  assert.notEqual(tooLarge.status, 0)
  assert.match(tooLarge.output, /exceeds max.*5500 tokens/)

  succeeds(command(root, "git", "restore", "--staged", "source.ts"))
  put(".env.local", "EXAMPLE=local\n")
  succeeds(command(root, "git", "add", ".env.local"))
  rmSync(path.join(root, ".env.local"))
  const generated = command(root, "git", "commit", "-m", "local env in the index")
  assert.notEqual(generated.status, 0)
  assert.match(generated.output, /generated or local-only files/)
  succeeds(command(root, "git", "restore", "--staged", ".env.local"))

  appendFileSync(path.join(root, "package-lock.json"), "\n")
  succeeds(command(root, "git", "add", "package-lock.json"))
  rmSync(path.join(root, "package-lock.json"))
  const lockOnly = command(root, "git", "commit", "-m", "lockfile only")
  assert.notEqual(lockOnly.status, 0)
  assert.match(lockOnly.output, /package-lock.json is staged without any package.json change/)
  succeeds(command(root, "git", "restore", "--staged", "package-lock.json"))

  succeeds(command(root, "git", "switch", "-c", "schema-change"))
  succeeds(command(root, "git", "rm", "supabase/migrations/01 baseline.sql"))
  const migration = command(root, "git", "commit", "-m", "remove published migration")
  assert.notEqual(migration.status, 0)
  assert.match(migration.output, /migrations already on main are forward-only/)
  assert.match(migration.output, /01 baseline\.sql/)
})
