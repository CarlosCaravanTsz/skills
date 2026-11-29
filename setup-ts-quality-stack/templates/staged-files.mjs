#!/usr/bin/env node
import { spawnSync } from "node:child_process"
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

const ROOT = process.cwd()
const GIT_MAX_BUFFER = 128 * 1024 * 1024
const LOCKFILES = [
  "bun.lock",
  "bun.lockb",
  "pnpm-lock.yaml",
  "yarn.lock",
  "package-lock.json",
  "npm-shrinkwrap.json",
]
const FORMATTABLE = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs|json|jsonc|css|html)$/
const AUTO_CONFIGS = [".oxfmtrc.json", ".oxfmtrc.jsonc", "oxfmt.config.ts", "oxfmt.config.mts"]
const EXPLICIT_CONFIGS = [
  ".oxfmtrc.mjs",
  ".oxfmtrc.js",
  ".oxfmtrc.cjs",
  "oxfmt.config.mjs",
  "oxfmt.config.js",
  "oxfmt.config.cjs",
]
const IGNORE_FILES = new Set([".editorconfig", ".gitignore", ".prettierignore"])
const SIZE_FILES = new Set(["scripts/check-file-size.mjs", "scripts/file-size-allowlist.json"])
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
  const result = spawnSync("git", args, { maxBuffer: GIT_MAX_BUFFER })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(result.stderr.toString("utf8"))
  return result.stdout
}

function* stagedBlobs(entries) {
  if (entries.length === 0) return
  const result = spawnSync("git", ["cat-file", "--batch"], {
    input: entries.map(([, { blob }]) => `${blob}\n`).join(""),
    maxBuffer: GIT_MAX_BUFFER,
  })
  if (result.error?.code === "ENOBUFS" && entries.length > 1) {
    const middle = Math.ceil(entries.length / 2)
    yield* stagedBlobs(entries.slice(0, middle))
    yield* stagedBlobs(entries.slice(middle))
    return
  }
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(result.stderr.toString("utf8"))

  const output = result.stdout
  let offset = 0
  for (const [file, { mode, blob }] of entries) {
    const newline = output.indexOf(10, offset)
    if (newline < 0) throw new Error(`Missing Git blob header for ${file}`)
    const [object, type, size] = output.toString("utf8", offset, newline).split(" ")
    const bytes = Number(size)
    const end = newline + 1 + bytes
    if (
      object !== blob ||
      type !== "blob" ||
      !Number.isSafeInteger(bytes) ||
      bytes < 0 ||
      output[end] !== 10
    )
      throw new Error(`Invalid Git blob for ${file}`)
    yield [file, mode, output.subarray(newline + 1, end)]
    offset = end + 1
  }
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

function inside(root, file) {
  const relative = path.relative(root, file)
  return relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative)
}

function formatterNeedsProject(file, contents, mode) {
  if (mode === "120000" || !/\.jsonc?$/.test(file)) return true
  try {
    const options = JSON.parse(contents.toString("utf8"))
    return Boolean(
      options.sortTailwindcss || options.overrides?.some(({ options }) => options?.sortTailwindcss),
    )
  } catch {
    // Oxfmt also supports comments and trailing commas. Keep every staged input in that case.
    return true
  }
}

function linkModules(snapshot, directory) {
  const actual = path.join(ROOT, directory, "node_modules")
  const staged = path.join(snapshot, directory, "node_modules")
  if (!existsSync(actual) || existsSync(staged)) return

  // Installed third-party dependencies can be shared with the worktree. Redirect workspace package
  // links to the snapshot so config imports by package name also read staged files.
  function linkEntries(source, destination) {
    mkdirSync(destination, { recursive: true })
    for (const entry of readdirSync(source)) {
      const installed = path.join(source, entry)
      const linked = path.join(destination, entry)
      const stat = lstatSync(installed)
      if (source === actual && entry.startsWith("@") && stat.isDirectory()) {
        linkEntries(installed, linked)
        continue
      }
      let target = installed
      if (stat.isSymbolicLink() && existsSync(installed)) {
        const resolved = realpathSync.native(installed)
        const relative = path.relative(ROOT, resolved)
        if (inside(ROOT, resolved) && !relative.split(path.sep).includes("node_modules"))
          target = path.join(snapshot, relative)
      }
      symlinkSync(target, linked, stat.isDirectory() ? "junction" : undefined)
    }
  }
  linkEntries(actual, staged)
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
const index = new Map()
for (const entry of git("ls-files", "--stage", "-z").toString("utf8").split("\0").filter(Boolean)) {
  const tab = entry.indexOf("\t")
  const [mode, blob, stage] = entry.slice(0, tab).split(" ")
  if (stage === "0" && (mode.startsWith("100") || mode === "120000"))
    index.set(entry.slice(tab + 1), { mode, blob })
}

const explicit = process.env.OXFMT_CONFIG
if (explicit && !inside(ROOT, path.resolve(ROOT, explicit)))
  reject("OXFMT_CONFIG must refer to a file in the repository.")
const config = explicit
  ? path.relative(ROOT, path.resolve(ROOT, explicit))
  : AUTO_CONFIGS.some((file) => index.has(file))
    ? undefined
    : EXPLICIT_CONFIGS.find((file) => index.has(file))
if (explicit && !index.has(config)) reject("OXFMT_CONFIG must refer to a file in the index.")

const checked = staged.filter(
  (file) => FORMATTABLE.test(file) && index.get(file)?.mode.startsWith("100"),
)
if (checked.length === 0) process.exit(0)

const checkDirectories = new Set(["."])
for (const file of checked) {
  let directory = path.posix.dirname(file)
  while (!checkDirectories.has(directory)) {
    checkDirectories.add(directory)
    directory = path.posix.dirname(directory)
  }
}
const configs = config
  ? [config]
  : [...checkDirectories]
      .flatMap((directory) => AUTO_CONFIGS.map((name) => path.posix.join(directory, name)))
      .filter((file) => index.has(file))
const needsProjectFiles = configs.some((file) => {
  const { mode, blob } = index.get(file)
  return formatterNeedsProject(file, git("cat-file", "blob", blob), mode)
})
const configFiles = new Set(configs)

const snapshot = mkdtempSync(path.join(tmpdir(), "staged-"))
let status = 0
try {
  const targets = new Set(checked)
  const packages = new Set(["."])
  const inputs = [...index].filter(
    ([file]) =>
      needsProjectFiles ||
      targets.has(file) ||
      configFiles.has(file) ||
      SIZE_FILES.has(file) ||
      IGNORE_FILES.has(path.posix.basename(file)),
  )
  for (const [file, mode, contents] of stagedBlobs(inputs)) {
    const base = path.posix.basename(file)
    const destination = path.join(snapshot, file)
    mkdirSync(path.dirname(destination), { recursive: true })
    if (mode === "120000") {
      const target = contents.toString("utf8")
      if (
        !path.isAbsolute(target) &&
        inside(snapshot, path.resolve(path.dirname(destination), target))
      ) {
        symlinkSync(target, destination)
      } else if (configFiles.has(file)) {
        throw new Error(
          `The staged Oxfmt configuration must resolve within the repository: ${file}`,
        )
      }
      continue
    }
    writeFileSync(destination, contents, { mode: mode === "100755" ? 0o755 : 0o644 })
    if (base === "package.json") packages.add(path.posix.dirname(file))
  }
  if (checked.length > 0) {
    for (const file of configs) {
      if (!existsSync(path.join(snapshot, file)))
        throw new Error(`Stage the Oxfmt configuration and its link target together: ${file}`)
    }
    status = run(
      process.execPath,
      [path.join(snapshot, "scripts", "check-file-size.mjs"), ...checked],
      {
        env: { ...process.env, FILE_SIZE_CONTENT_ROOT: snapshot },
      },
    )
    if (status === 0) {
      const modules = path.join(ROOT, "node_modules")
      if (needsProjectFiles) {
        for (const directory of packages) linkModules(snapshot, directory)
      } else if (existsSync(modules)) {
        symlinkSync(modules, path.join(snapshot, "node_modules"), "junction")
      }
      const args = ["--check", "--no-error-on-unmatched-pattern"]
      if (config) args.push("-c", `./${config}`)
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
