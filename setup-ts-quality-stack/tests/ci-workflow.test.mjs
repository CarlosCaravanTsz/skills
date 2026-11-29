import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"

const act = process.env.QUALITY_ACT ?? "act"
const scaffold = new URL("../templates/scaffold/", import.meta.url)

test("PR events select checks on the merge commit and report a conclusive gate", async (t) => {
  if (spawnSync(act, ["--version"]).error?.code === "ENOENT") {
    t.skip("Install act or set QUALITY_ACT to its path to run these workflow events.")
    return
  }
  const fixture = mkdtempSync(path.join(tmpdir(), "quality-ci-"))
  const root = path.join(fixture, "consumer")
  mkdirSync(path.join(root, ".github/workflows"), { recursive: true })
  t.after(() => rmSync(fixture, { recursive: true, force: true }))
  const env = { ...process.env }
  delete env.NODE_TEST_CONTEXT

  function run(executable, ...args) {
    const result = spawnSync(executable, args, {
      cwd: root,
      env,
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
    })
    if (result.error) throw result.error
    return { status: result.status, output: result.stdout + result.stderr }
  }

  function checked(executable, ...args) {
    const result = run(executable, ...args)
    assert.equal(result.status, 0, result.output)
    return result.output.trim()
  }

  const git = (...args) => checked("git", ...args)
  function commit(message) {
    git("add", ".")
    git("commit", "-m", message)
    return git("rev-parse", "HEAD")
  }

  const put = (file, content) => writeFileSync(path.join(root, file), content)
  copyFileSync(
    new URL(".github/workflows/ci.yml", scaffold),
    path.join(root, ".github/workflows/ci.yml"),
  )
  copyFileSync(new URL(".node-version", scaffold), path.join(root, ".node-version"))
  mkdirSync(path.join(root, "scripts"))
  copyFileSync(
    new URL("../review-scope.mjs", scaffold),
    path.join(root, "scripts/review-scope.mjs"),
  )
  put(
    "package.json",
    JSON.stringify({
      name: "ci-consumer",
      packageManager: "bun@1.4.5",
      scripts: {
        "check:fast": "node --test unit.test.mjs",
        "test:integration": "node --test integration.test.mjs",
        build: "node --check integration.test.mjs",
      },
    }),
  )
  put(
    "unit.test.mjs",
    `import assert from "node:assert/strict"
import { test } from "node:test"
test("consumer unit test", () => assert.equal(2 + 2, 4))
`,
  )
  put(
    "integration.test.mjs",
    `import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
test("consumer integration against the new base", () => {
  assert.equal(readFileSync("base.txt", "utf8"), "base-v2\\n")
  assert.equal(readFileSync("change.txt", "utf8"), "feature\\n")
})
`,
  )
  git("init", "-b", "main")
  git("config", "user.name", "Workflow tests")
  git("config", "user.email", "tests@example.com")
  checked("bun", "install", "--silent", "--lockfile-only")
  const initial = commit("Initial")
  put("base.txt", "base-v2\n")
  const base = commit("Update the base independently")

  function prepareFeature(branch, file, contents) {
    git("switch", "-c", branch, initial)
    put(file, contents)
    const head = commit("Consumer update")
    git("switch", "-c", `merge-${branch}`, base)
    git("merge", "--no-ff", "-m", "Test merge with base", branch)
    return { branch, head, merge: git("rev-parse", "HEAD") }
  }

  const feature = prepareFeature("feature", "change.txt", "feature\n")
  const docs = prepareFeature("docs", "README.md", "Documentation\n")
  const broken = prepareFeature("broken", "change.txt", "regressed\n")
  const eventPath = path.join(fixture, "event.json")
  const cases = [
    { name: "draft", revision: feature, action: "opened", draft: true, integration: false },
    {
      name: "draft asks for integration",
      revision: feature,
      action: "labeled",
      draft: true,
      requested: true,
      integration: true,
    },
    {
      name: "draft becomes ready",
      revision: feature,
      action: "ready_for_review",
      integration: true,
    },
    { name: "opened ready", revision: feature, action: "opened", integration: true },
    {
      name: "ready PR receives an update",
      revision: feature,
      action: "synchronize",
      integration: true,
    },
    { name: "documentation only", revision: docs, action: "opened", integration: false },
    {
      name: "integration fails the final gate",
      revision: broken,
      action: "synchronize",
      integration: true,
      failure: true,
    },
  ]

  for (const scenario of cases) {
    await t.test(scenario.name, () => {
      const {
        action,
        draft = false,
        requested = false,
        integration,
        failure = false,
        revision,
      } = scenario
      git("switch", "--detach", revision.merge)
      const label = { name: "ci:integration" }
      writeFileSync(
        eventPath,
        JSON.stringify({
          action,
          ...(requested ? { label } : {}),
          number: 27,
          pull_request: {
            number: 27,
            draft,
            labels: requested ? [label] : [],
            base: { ref: "main", sha: base },
            head: { ref: revision.branch, sha: revision.head },
            merge_commit_sha: revision.merge,
          },
        }),
      )
      const result = run(
        act,
        "--no-cache-server",
        "-P",
        "ubuntu-latest=-self-hosted",
        "pull_request",
        "-e",
        eventPath,
      )
      assert.equal(result.status, failure ? 1 : 0, result.output)
      assert.match(result.output, /consumer unit test/)
      if (integration) assert.match(result.output, /consumer integration against the new base/)
      else assert.doesNotMatch(result.output, /consumer integration against the new base/)
      assert.match(result.output, draft ? /ci\/draft-gate\s*\]/ : /ci\/merge-gate\s*\]/)
      if (failure)
        assert.match(
          result.output,
          /Checks did not pass: fast=success integration=failure required=true/,
        )
      else assert.match(result.output, /All applicable checks passed/)
    })
  }
})
