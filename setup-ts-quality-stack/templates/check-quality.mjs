#!/usr/bin/env node

import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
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

const TOOL_CACHES = new Set([".vite", ".vite-temp", ".cache", ".vitest-cache"])
const WORKSPACE_TOOL_DIRECTORIES = new Set([".git", ".turbo"])

function fingerprintDependencies(hash, root, packages) {
  const installed = new Set()
  const links = []

  function visit(file, stat, workspaceFiles = false) {
    const relative = path.relative(root, file)
    const identity = [relative, stat.dev, stat.ino, stat.mode]
    if (stat.isSymbolicLink()) {
      const target = path.relative(root, realpathSync.native(file))
      links.push(path.resolve(root, target))
      hash.update(JSON.stringify([...identity, stat.ctimeMs, target]))
      return true
    }
    installed.add(file)
    if (stat.isFile()) {
      // A rebuild can rewrite a package file in place without changing the lockfile or directory.
      hash.update(JSON.stringify([...identity, stat.size, stat.mtimeMs, stat.ctimeMs]))
      return true
    }
    if (!stat.isDirectory()) return false
    // Directory identities track replacement. Enumerating children tracks additions and removals
    // without including timestamp changes from known tool cache directories.
    hash.update(JSON.stringify(identity))
    for (const entry of readdirSync(file).sort()) {
      const child = path.join(file, entry)
      if (workspaceFiles && installed.has(child)) continue
      if (workspaceFiles && packages.has(file) && WORKSPACE_TOOL_DIRECTORIES.has(entry)) continue
      const childStat = fileStat(child)
      if (!childStat) return false
      if (
        path.basename(file) === "node_modules" &&
        TOOL_CACHES.has(entry) &&
        childStat.isDirectory()
      )
        continue
      if (!visit(child, childStat, workspaceFiles)) return false
    }
    return true
  }

  for (const workspace of packages) {
    if (
      [".pnp.cjs", ".pnp.js", ".pnp.loader.mjs"].some((name) =>
        fileStat(path.join(workspace, name)),
      )
    )
      return false
    const modules = path.join(workspace, "node_modules")
    const stat = fileStat(modules)
    if (!stat) continue
    if (!stat.isDirectory() || !visit(modules, stat)) return false
  }
  // Workspace links may resolve to ignored build output. Include those files alongside the
  // installed packages. The workspace's node_modules has already been visited separately.
  for (const target of links) {
    if (installed.has(target)) continue
    if (!packages.has(target)) return false
    const stat = fileStat(target)
    if (!stat?.isDirectory() || !visit(target, stat, true)) return false
  }
  return true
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
  const root = realpathSync.native(".")
  const packages = new Set([root])
  for (const file of [...new Set(files.split("\0").filter(Boolean))].sort()) {
    const stat = fileStat(file)
    // Repositories with symlinks or submodules may depend on content outside this file list.
    if (stat && !stat.isFile()) return undefined
    hash.update(JSON.stringify([file, stat?.mode, stat ? digest(readFileSync(file)) : null]))
    if (stat && path.basename(file) === "package.json")
      packages.add(path.join(root, path.dirname(file)))
  }
  try {
    if (!fingerprintDependencies(hash, root, packages)) return undefined
  } catch (error) {
    // Unreadable entries and concurrent removals mean this installation cannot be fingerprinted.
    if (typeof error.code !== "string") throw error
    return undefined
  }
  return hash.digest("hex")
}

const cachePath = !process.env.CI && git("rev-parse", "--git-path", "quality-checks")?.trimEnd()
const fresh = process.env.QUALITY_CHECK_FRESH === "1"
// Only the local wrapper fingerprints installed files. A Turbo cache hit underneath it could
// replay a task from before a rebuild, and writing that task's result could taint direct runs.
const checkEnv =
  !process.env.CI || fresh ? { ...process.env, TURBO_CACHE: "local:,remote:" } : process.env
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
    env: checkEnv,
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
