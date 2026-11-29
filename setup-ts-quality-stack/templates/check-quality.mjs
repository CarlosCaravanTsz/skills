#!/usr/bin/env node

import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import path from "node:path"

const [runner, ...checks] = process.argv.slice(2)
if (!runner || checks.length === 0) {
  console.error("Usage: node scripts/check-quality.mjs <package manager> <script> [<script>...]")
  process.exit(1)
}

function git(...args) {
  const result = spawnSync("git", args, { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 })
  return result.status === 0 ? result.stdout : undefined
}

function digest(contents) {
  return createHash("sha256").update(contents).digest("hex")
}

function fileStat(file) {
  try {
    return lstatSync(file, { throwIfNoEntry: false })
  } catch (error) {
    if (error.code !== "ENOTDIR") throw error
  }
}

// Cache against the worktree the scripts actually read. Ignored output (including test and
// build caches) is excluded. Lockfiles and workspace manifests are ordinary inputs.
function fingerprint() {
  const files = git("ls-files", "-z", "--cached", "--others", "--exclude-standard")
  if (files === undefined) return undefined

  const hash = createHash("sha256")
  hash.update(
    JSON.stringify([
      process.version,
      process.execPath,
      process.platform,
      process.arch,
      process.env.npm_config_user_agent,
      process.env.PATH,
      process.env.NODE_ENV,
    ]),
  )
  const packages = new Set(["."])
  for (const file of [...new Set(files.split("\0").filter(Boolean))].sort()) {
    const stat = fileStat(file)
    // Repositories with symlinks or submodules may depend on content outside this file list.
    if (stat && !stat.isFile()) return undefined
    hash.update(JSON.stringify([file, stat?.mode, stat ? digest(readFileSync(file)) : null]))
    if (path.basename(file) === "package.json") packages.add(path.dirname(file))
  }
  for (const directory of packages) {
    // Vitest and other tools create dot-directories inside node_modules during a check.
    // Record package entries and installer state without using the parent directory timestamp.
    const modules = path.join(directory, "node_modules")
    const install = fileStat(modules)
    hash.update(JSON.stringify([modules, install?.ino]))
    if (install?.isDirectory()) {
      for (const entry of readdirSync(modules).sort()) {
        if (entry.startsWith(".")) continue
        const dependency = path.join(modules, entry)
        const stat = fileStat(dependency)
        hash.update(JSON.stringify([dependency, stat?.ino, stat?.ctimeMs]))
      }
    }
    for (const installPath of [
      "node_modules/.bin",
      "node_modules/.bun",
      "node_modules/.pnpm",
      "node_modules/.package-lock.json",
      "node_modules/.modules.yaml",
      "node_modules/.yarn-integrity",
      ".pnp.cjs",
      ".pnp.loader.mjs",
    ]) {
      const stat = fileStat(path.join(directory, installPath))
      hash.update(JSON.stringify([directory, installPath, stat?.ino, stat?.mtimeMs, stat?.ctimeMs]))
    }
  }
  return hash.digest("hex")
}

const cachePath = !process.env.CI && git("rev-parse", "--git-path", "quality-checks")?.trimEnd()
const fresh = process.env.QUALITY_CHECK_FRESH === "1"
for (const check of checks) {
  const before = cachePath ? fingerprint() : undefined
  const marker = before
    ? path.join(cachePath, digest(JSON.stringify([runner, check, before])))
    : undefined
  if (marker && !fresh && existsSync(marker)) {
    console.log(`Reusing successful ${check} for this content and dependency installation.`)
    continue
  }

  if (marker && fresh) rmSync(marker, { force: true })
  const result = spawnSync(runner, ["run", check], {
    stdio: "inherit",
    shell: process.platform === "win32",
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
  if (marker && before === fingerprint()) {
    mkdirSync(cachePath, { recursive: true })
    writeFileSync(marker, "", { flag: "a" })
  }
}
