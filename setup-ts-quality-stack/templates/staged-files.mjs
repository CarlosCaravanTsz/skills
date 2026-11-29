#!/usr/bin/env node
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

const ROOT = process.cwd()
const LOCKFILES = [
  "bun.lock",
  "bun.lockb",
  "pnpm-lock.yaml",
  "yarn.lock",
  "package-lock.json",
  "npm-shrinkwrap.json",
]
const FORMATTABLE = /\.(ts|tsx|js|jsx|mjs|cjs|json|jsonc|css|html)$/
const SUPPORT_FILES = new Set([
  ".oxfmtrc.json",
  ".oxfmtrc.jsonc",
  ".gitignore",
  ".prettierignore",
  "scripts/check-file-size.mjs",
  "scripts/file-size-allowlist.json",
])
const FORBIDDEN = [
  /(^|\/)\.next\//,
  /(^|\/)\.turbo\//,
  /(^|\/)dist\//,
  /(^|\/)coverage\//,
  /(^|\/)reports\//,
  /(^|\/)\.stryker-tmp\//,
  /\.tsbuildinfo$/,
  /(^|\/)signing_keys\.json$/,
]

function git(...args) {
  const result = spawnSync("git", args, { maxBuffer: 128 * 1024 * 1024 })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(result.stderr.toString("utf8"))
  return result.stdout
}

function gitHas(object) {
  const result = spawnSync("git", ["cat-file", "-e", object], { stdio: "ignore" })
  if (result.error) throw result.error
  return result.status === 0
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", ...options })
  if (result.error) throw result.error
  return result.status ?? 1
}

function reject(message, files = []) {
  console.error(`✗ Pre-commit blocked: ${message}`)
  for (const file of files) console.error(`  - ${file}`)
  process.exit(1)
}

const diff = git("diff", "--cached", "--no-renames", "--name-status", "-z")
  .toString("utf8")
  .split("\0")
const changes = new Map()
for (let i = 0; i + 1 < diff.length; i += 2) changes.set(diff[i + 1], diff[i])
const staged = [...changes.keys()].filter((file) => changes.get(file) !== "D")

const forbidden = staged.filter((file) => {
  const base = path.posix.basename(file)
  return (
    (/^\.env(\..+)?$/.test(base) && base !== ".env.example") ||
    FORBIDDEN.some((re) => re.test(file))
  )
})
if (forbidden.length > 0) {
  reject(
    "generated or local-only files are staged. Unstage them and use .env.example as the env contract.",
    forbidden,
  )
}

const lockfiles = process.env.LOCKFILE ? [process.env.LOCKFILE] : LOCKFILES
const changedLock = lockfiles.find((file) => changes.has(file))
if (
  process.env.ALLOW_LOCKFILE_ONLY !== "1" &&
  changedLock &&
  ![...changes.keys()].some((file) => path.posix.basename(file) === "package.json")
) {
  reject(
    `${changedLock} is staged without any package.json change. Override if intentional: ALLOW_LOCKFILE_ONLY=1 git commit ...`,
  )
}

const migrations = process.env.MIGRATIONS_DIR ?? "supabase/migrations"
if (migrations && process.env.ALLOW_MIGRATION_EDIT !== "1") {
  const touched = [...changes].filter(
    ([file, status]) => file.startsWith(`${migrations}/`) && /[MDT]/.test(status),
  )
  if (touched.length > 0) {
    const base = ["origin/main", "main", "origin/master", "master"].find(gitHas)
    const branch = git("rev-parse", "--abbrev-ref", "HEAD").toString("utf8").trim()
    const violations = touched
      .map(([file]) => file)
      .filter(
        (file) => !base || branch === "main" || branch === "master" || gitHas(`${base}:${file}`),
      )
    if (violations.length > 0) {
      reject(
        `migrations already on ${base ?? "HEAD"} are forward-only. Create a new migration. Override for intentional squashes: ALLOW_MIGRATION_EDIT=1 git commit ...`,
        violations,
      )
    }
  }
}
if (!staged.some((file) => FORMATTABLE.test(file))) process.exit(0)

// Copy raw Git blobs so checkout filters and unstaged configuration cannot change the result.
const index = git("ls-files", "--stage", "-z").toString("utf8").split("\0").filter(Boolean)
const snapshot = mkdtempSync(path.join(tmpdir(), "staged-"))
let status = 0
try {
  const targets = new Set(staged)
  const checked = []
  for (const entry of index) {
    const tab = entry.indexOf("\t")
    const [mode, blob, stage] = entry.slice(0, tab).split(" ")
    const file = entry.slice(tab + 1)
    const changed = targets.has(file) && FORMATTABLE.test(file)
    if (stage !== "0" || !mode.startsWith("100")) continue
    // Tailwind formatters can load a stylesheet and its CSS imports relative to the config.
    if (!changed && !SUPPORT_FILES.has(file) && !file.endsWith(".css")) continue
    const destination = path.join(snapshot, file)
    mkdirSync(path.dirname(destination), { recursive: true })
    writeFileSync(destination, git("cat-file", "blob", blob))
    if (changed) checked.push(file)
  }
  if (checked.length > 0) {
    status = run(
      process.execPath,
      [path.join(snapshot, "scripts", "check-file-size.mjs"), ...checked],
      {
        env: { ...process.env, FILE_SIZE_CONTENT_ROOT: snapshot },
      },
    )
    if (status === 0) {
      const modules = path.join(ROOT, "node_modules")
      if (existsSync(modules)) symlinkSync(modules, path.join(snapshot, "node_modules"), "junction")
      const args = ["--check", "--no-error-on-unmatched-pattern"]
      const config = [".oxfmtrc.json", ".oxfmtrc.jsonc"].find((file) =>
        existsSync(path.join(snapshot, file)),
      )
      if (config) args.push("-c", config)
      status = run(
        "sh",
        ["-c", 'exec oxfmt "$@"', "oxfmt", ...args, "--", ...checked.map((file) => `./${file}`)],
        {
          cwd: snapshot,
          env: {
            ...process.env,
            PATH: [path.join(modules, ".bin"), process.env.PATH].join(path.delimiter),
          },
        },
      )
      if (status !== 0)
        console.error("✗ Staged content is not formatted. Run the `fmt` script, then re-stage.")
    }
  }
} finally {
  rmSync(snapshot, { recursive: true, force: true })
}
process.exitCode = status
