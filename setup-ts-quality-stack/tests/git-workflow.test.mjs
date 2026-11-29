import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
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
for (const cache of [".vite", ".cache", ".vitest-cache"]) {
  mkdirSync("node_modules/" + cache, { recursive: true })
}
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

test("installed dependency edits and npm rebuild invalidate a successful check", (t) => {
  const root = repository(t)
  const scaffold = JSON.parse(readFileSync(new URL("scaffold/package.json", templates), "utf8"))
  const pkg = mkdtempSync(path.join(tmpdir(), "quality-dependency-"))
  t.after(() => rmSync(pkg, { recursive: true, force: true }))
  writeFileSync(
    path.join(pkg, "package.json"),
    JSON.stringify({
      name: "@fixture/dep",
      version: "1.0.0",
      main: "lib/runtime.cjs",
      scripts: { postinstall: "node build.cjs" },
    }),
  )
  mkdirSync(path.join(pkg, "lib"))
  writeFileSync(path.join(pkg, "lib/runtime.cjs"), "module.exports = 42\n")
  writeFileSync(
    path.join(pkg, "build.cjs"),
    'require("node:fs").appendFileSync("lib/runtime.cjs", "module.exports -= 1\\n")\n',
  )
  succeeds(command(root, "npm", "pack", pkg, "--offline", "--ignore-scripts"))
  writeFileSync(
    path.join(root, "package.json"),
    JSON.stringify({
      name: "retrofit-with-turbo",
      packageManager: `npm@${command(root, "npm", "--version").output.trim()}`,
      scripts: {
        "check:fast": "node check-quality.mjs npm check:fast:run",
        "check:fast:run": "turbo run verify",
        verify: "node verify.cjs",
      },
      devDependencies: { turbo: scaffold.devDependencies.turbo },
    }),
  )
  writeFileSync(path.join(root, ".gitignore"), "node_modules/\n.turbo/\n")
  writeFileSync(path.join(root, "turbo.json"), JSON.stringify({ tasks: { verify: {} } }))
  writeFileSync(
    path.join(root, "verify.cjs"),
    'require("node:assert/strict").equal(require("@fixture/dep"), 42)\n',
  )
  copyFileSync(new URL("check-quality.mjs", templates), path.join(root, "check-quality.mjs"))
  succeeds(
    command(
      root,
      "npm",
      "install",
      "./fixture-dep-1.0.0.tgz",
      "--prefer-offline",
      "--ignore-scripts",
    ),
  )
  const runtime = path.join(root, "node_modules/@fixture/dep/lib/runtime.cjs")
  const verify = () => command(root, "npm", "run", "check:fast")
  succeeds(command(root, "npm", "run", "check:fast:run"))
  succeeds(verify())
  assert.match(verify().output, /Reusing successful check:fast:run/)

  writeFileSync(runtime, "module.exports = 41\n")
  const edited = verify()
  assert.notEqual(edited.status, 0, edited.output)
  assert.match(edited.output, /41 !== 42/)

  writeFileSync(runtime, "module.exports = 42\n")
  succeeds(verify())
  succeeds(command(root, "npm", "rebuild", "@fixture/dep", "--offline"))
  const rebuilt = verify()
  assert.notEqual(rebuilt.status, 0, rebuilt.output)
  assert.match(rebuilt.output, /41 !== 42/)

  writeFileSync(runtime, "module.exports = 42\n")
  succeeds(verify())
  succeeds(command(root, "npm", "ci", "--offline", "--ignore-scripts"))
  const reinstalled = verify()
  succeeds(reinstalled)
  assert.doesNotMatch(reinstalled.output, /Reusing successful check:fast:run/)

  rmSync(runtime)
  symlinkSync(path.join(pkg, "lib/runtime.cjs"), runtime)
  succeeds(verify())
  const external = verify()
  succeeds(external)
  assert.doesNotMatch(external.output, /Reusing successful check:fast:run/)
  writeFileSync(path.join(pkg, "lib/runtime.cjs"), "module.exports = 41\n")
  const changedExternal = verify()
  assert.notEqual(changedExternal.status, 0, changedExternal.output)
  assert.match(changedExternal.output, /41 !== 42/)
})

test("changes to a linked workspace's ignored build output invalidate checks", (t) => {
  const root = repository(t)
  const put = (file, contents) => writeFileSync(path.join(root, file), contents)
  mkdirSync(path.join(root, "packages/dep/dist/node_modules/bundled"), { recursive: true })
  mkdirSync(path.join(root, "node_modules"))
  symlinkSync("../packages/dep", path.join(root, "node_modules/dep"), "dir")
  put(".gitignore", "node_modules/\ndist/\n.turbo/\n")
  put("package.json", JSON.stringify({ scripts: { verify: "node verify.cjs" } }))
  put("packages/dep/package.json", JSON.stringify({ main: "dist/index.cjs" }))
  put(
    "verify.cjs",
    `const fs = require("node:fs")
fs.mkdirSync("packages/dep/.turbo", { recursive: true })
fs.writeFileSync("packages/dep/.turbo/test.log", "ran verify\\n")
require("node:assert/strict").equal(require("dep"), 42)
`,
  )
  put("packages/dep/dist/index.cjs", 'module.exports = require("bundled")\n')
  const bundled = "packages/dep/dist/node_modules/bundled/index.js"
  put(bundled, "module.exports = 42\n")
  copyFileSync(new URL("check-quality.mjs", templates), path.join(root, "check-quality.mjs"))
  const check = () => command(root, "node", "check-quality.mjs", "npm", "verify")
  succeeds(check())
  assert.match(check().output, /Reusing successful verify/)

  put(bundled, "module.exports = 41\n")
  const changedBundled = check()
  assert.notEqual(changedBundled.status, 0, changedBundled.output)
  assert.match(changedBundled.output, /41 !== 42/)
  put(bundled, "module.exports = 42\n")
  succeeds(check())

  put("packages/dep/dist/index.cjs", "module.exports = 41\n")
  const changed = check()
  assert.notEqual(changed.status, 0, changed.output)
  assert.match(changed.output, /41 !== 42/)
})

test("review:ready checks the selected suite on the published clean commit before changing the PR", (t) => {
  const root = repository(t)
  const scaffold = JSON.parse(readFileSync(new URL("scaffold/package.json", templates), "utf8"))
  const put = (file, contents) => writeFileSync(path.join(root, file), contents)
  mkdirSync(path.join(root, "scripts"))
  mkdirSync(path.join(root, "node_modules/.bin"), { recursive: true })
  put(".gitignore", "node_modules/\n")
  put(
    "package.json",
    JSON.stringify({
      scripts: {
        "review:ready": scaffold.scripts["review:ready"],
        "check:fast": "node suite.cjs fast",
        check: "node suite.cjs full",
      },
    }),
  )
  put(
    "suite.cjs",
    `const { existsSync } = require("node:fs")
console.log("ran " + process.argv[2] + " suite")
if (existsSync("node_modules/failed-check") ||
    (process.argv[2] === "full" && existsSync("node_modules/failed-full-check"))) process.exit(7)
`,
  )
  copyFileSync(new URL("review-ready.mjs", templates), path.join(root, "scripts/review-ready.mjs"))
  copyFileSync(new URL("review-scope.mjs", templates), path.join(root, "scripts/review-scope.mjs"))
  put(
    "node_modules/.bin/gh",
    `#!/usr/bin/env node
const assert = require("node:assert/strict")
const { appendFileSync, existsSync, readFileSync } = require("node:fs")
const args = process.argv.slice(2)
const url = "https://example.test/fixture/consumer/pull/37"
assert.equal(args[0], "pr")
if (args[1] === "view") {
  assert.ok(["37", url].includes(args.at(-1)))
  console.log(JSON.stringify({
    headRefOid: readFileSync("node_modules/published-head", "utf8"),
    baseRefOid: readFileSync("node_modules/published-base", "utf8"),
    labels: existsSync("node_modules/integration-label")
      ? [{ name: readFileSync("node_modules/integration-label", "utf8") }]
      : [],
    url,
    state: "OPEN",
    isDraft: !existsSync("node_modules/already-ready"),
  }))
} else if (args[1] === "ready") {
  assert.deepEqual(args, ["pr", "ready", url])
  appendFileSync("node_modules/pr-actions", "ready\\n")
  console.log("marked ready")
} else {
  assert.deepEqual(args, ["pr", "edit", url, "--add-reviewer", "reviewer"])
  appendFileSync("node_modules/pr-actions", "requested review\\n")
  console.log("requested review")
}
`,
  )
  succeeds(command(root, "chmod", "+x", "node_modules/.bin/gh"))
  succeeds(command(root, "git", "add", "."))
  succeeds(command(root, "git", "commit", "-m", "review base"))
  const revision = () => command(root, "git", "rev-parse", "HEAD").output.trim()
  put("node_modules/published-base", revision())
  put("README.md", "Documentation for the consumer.\n")
  succeeds(command(root, "git", "add", "README.md"))
  succeeds(command(root, "git", "commit", "-m", "review documentary change"))
  const head = revision()
  const ready = (mode, ...args) => command(root, "bun", "run", "review:ready", mode, "37", ...args)
  const actions = path.join(root, "node_modules/pr-actions")
  put("node_modules/published-head", head)

  put("node_modules/failed-check", "")
  const failing = ready("fast")
  assert.equal(failing.status, 7, failing.output)
  assert.match(failing.output, /ran fast suite/)
  assert.equal(existsSync(actions), false)
  rmSync(path.join(root, "node_modules/failed-check"))

  const fast = ready("fast")
  succeeds(fast)
  assert.match(fast.output, /ran fast suite[\s\S]*marked ready/)
  const full = ready("full")
  succeeds(full)
  assert.match(full.output, /ran full suite[\s\S]*marked ready/)
  assert.equal(readFileSync(actions, "utf8"), "ready\nready\n")
  rmSync(actions)

  put("node_modules/published-head", "0".repeat(head.length))
  const stale = ready("fast")
  assert.notEqual(stale.status, 0)
  assert.match(stale.output, /published PR head/)
  assert.equal(existsSync(actions), false)
  put("node_modules/published-head", head)

  put("untracked.txt", "outside the commit\n")
  const dirty = ready("fast")
  assert.notEqual(dirty.status, 0)
  assert.match(dirty.output, /clean worktree/)
  assert.equal(existsSync(actions), false)
  rmSync(path.join(root, "untracked.txt"))

  for (const label of ["ci:integration", "CI:Integration"]) {
    put("node_modules/integration-label", label)
    const labeled = ready("fast")
    assert.notEqual(labeled.status, 0, labeled.output)
    assert.match(labeled.output, /requires the full/)
    assert.equal(existsSync(actions), false)
  }
  rmSync(path.join(root, "node_modules/integration-label"))

  put("implementation.js", "export const value = 42\n")
  succeeds(command(root, "git", "add", "implementation.js"))
  succeeds(command(root, "git", "commit", "-m", "review code change"))
  put("node_modules/published-head", revision())
  put("node_modules/failed-full-check", "")
  const code = ready("fast")
  assert.notEqual(code.status, 0, code.output)
  assert.match(code.output, /requires the full/)
  assert.equal(existsSync(actions), false)

  put("node_modules/already-ready", "")
  const failedRerequest = ready("full", "--reviewer", "reviewer")
  assert.equal(failedRerequest.status, 7, failedRerequest.output)
  assert.equal(existsSync(actions), false)
  rmSync(path.join(root, "node_modules/failed-full-check"))
  const rerequest = ready("full", "--reviewer", "reviewer")
  succeeds(rerequest)
  assert.match(rerequest.output, /ran full suite[\s\S]*requested review/)
  assert.equal(readFileSync(actions, "utf8"), "requested review\n")
  rmSync(actions)
  rmSync(path.join(root, "node_modules/already-ready"))

  succeeds(command(root, "git", "switch", "-c", "common", head))
  mkdirSync(path.join(root, "docs"))
  put("docs/module.md", "A shared module guide.\n")
  succeeds(command(root, "git", "add", "docs"))
  succeeds(command(root, "git", "commit", "-m", "add the common guide"))
  const common = revision()
  succeeds(command(root, "git", "switch", "-c", "moved-base"))
  mkdirSync(path.join(root, "templates"))
  succeeds(command(root, "git", "mv", "docs/module.md", "templates/module.md"))
  succeeds(command(root, "git", "commit", "-m", "move guide outside docs"))
  put("node_modules/published-base", revision())
  succeeds(command(root, "git", "switch", "-c", "edit-guide", common))
  put("docs/module.md", "A revised module guide.\n")
  succeeds(command(root, "git", "add", "docs/module.md"))
  succeeds(command(root, "git", "commit", "-m", "edit guide at its original path"))
  put("node_modules/published-head", revision())
  const moved = ready("fast")
  assert.notEqual(moved.status, 0, moved.output)
  assert.match(moved.output, /requires the full/)
  assert.equal(existsSync(actions), false)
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

function formatterConsumer(t, config, fmt, dependencies = {}) {
  const root = repository(t)
  const scaffold = JSON.parse(readFileSync(new URL("scaffold/package.json", templates), "utf8"))
  for (const directory of [".githooks", "scripts", "src"]) mkdirSync(path.join(root, directory))
  copyFileSync(new URL("pre-commit", templates), path.join(root, ".githooks/pre-commit"))
  for (const file of ["staged-files.mjs", "check-file-size.mjs"]) {
    copyFileSync(new URL(file, templates), path.join(root, "scripts", file))
  }
  succeeds(command(root, "chmod", "+x", ".githooks/pre-commit"))
  const put = (file, contents) => writeFileSync(path.join(root, file), contents)
  put(".gitignore", "node_modules/\n")
  put(
    "package.json",
    JSON.stringify({
      scripts: { prepare: scaffold.scripts.prepare, fmt },
      devDependencies: { oxfmt: scaffold.devDependencies.oxfmt, ...dependencies },
    }),
  )
  for (const [file, contents] of Object.entries(config)) put(file, contents)
  succeeds(command(root, "npm", "install", "--prefer-offline", "--fetch-retries=0"))
  succeeds(command(root, "npm", "run", "fmt", "--", "."))
  succeeds(command(root, "git", "add", "."))
  succeeds(
    command(root, "git", "-c", "core.hooksPath=/dev/null", "commit", "-m", "adopt quality checks"),
  )
  return { root, put }
}

test("git commit uses the staged JavaScript Oxfmt config and its imported options", (t) => {
  const { root, put } = formatterConsumer(
    t,
    {
      ".oxfmtrc.mjs": 'export { default } from "./src/format-options.mjs"\n',
      "src/format-options.mjs": "export default { semi: false }\n",
    },
    "oxfmt -c .oxfmtrc.mjs",
  )
  put("src/source.ts", "export const result = 42;\n")
  succeeds(command(root, "git", "add", "src/source.ts"))
  put("src/source.ts", "export const result = 42\n")
  succeeds(command(root, "npm", "run", "fmt", "--", "--check", "src/source.ts"))
  const invalid = command(root, "git", "commit", "-m", "invalid for the staged config")
  assert.notEqual(invalid.status, 0, invalid.output)
  assert.match(invalid.output, /Staged content is not formatted/)

  succeeds(command(root, "git", "add", "src/source.ts"))
  put("src/format-options.mjs", "export default { semi: true };\n")
  succeeds(command(root, "git", "commit", "-m", "valid for the staged options"))
})

test("git commit loads a local Tailwind plugin from the index with a JSONC config", (t) => {
  const { root, put } = formatterConsumer(
    t,
    {
      ".oxfmtrc.jsonc": `{
  "semi": false,
  "sortTailwindcss": /* Local project stylesheet */ {
    "stylesheet": "./src/globals.css",
    "functions": ["cn"]
  }
}
`,
      "src/globals.css": '@import "tailwindcss";\n@plugin "./tailwind-plugin.cjs";\n',
      "src/tailwind-plugin.cjs":
        'module.exports = ({ addUtilities }) => addUtilities({ ".custom-order": { color: "red" } })\n',
    },
    "oxfmt",
    { tailwindcss: "4.3.3" },
  )
  put("src/styled.ts", 'export const styled = cn("flex text-2xl custom-order")\n')
  succeeds(command(root, "npm", "run", "fmt", "--", "--check", "src/styled.ts"))
  succeeds(command(root, "git", "add", "src/styled.ts"))
  put("src/tailwind-plugin.cjs", "module.exports = () => {}\n")
  succeeds(command(root, "git", "commit", "-m", "formatted with the staged Tailwind plugin"))

  succeeds(command(root, "git", "restore", "src/tailwind-plugin.cjs"))
  mkdirSync(path.join(root, "docs"))
  for (let i = 0; i < 250; i++) put(`docs/file-${i}.md`, `Document ${i}\n`)
  succeeds(command(root, "git", "add", "docs"))
  succeeds(command(root, "git", "commit", "-m", "add large documentation collection"))
  put("src/styled.ts", 'export const styled = cn("text-2xl flex custom-order")\n')
  assert.notEqual(command(root, "npm", "run", "fmt", "--", "--check", "src/styled.ts").status, 0)
  succeeds(command(root, "git", "add", "src/styled.ts"))
  const trace = path.join(root, "node_modules/git-trace.jsonl")
  const rejected = command(
    root,
    "env",
    `GIT_TRACE2_EVENT=${trace}`,
    "git",
    "commit",
    "-m",
    "misordered classes",
  )
  assert.notEqual(rejected.status, 0, rejected.output)
  assert.match(rejected.output, /Staged content is not formatted/)
  const blobReads = readFileSync(trace, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .filter(({ event, argv }) => event === "start" && argv[1] === "cat-file")
  assert.ok(blobReads.length < 10, `Expected batched Git reads, saw ${blobReads.length}`)
})
