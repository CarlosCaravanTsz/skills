import { spawnSync } from "node:child_process"
import { createRequire } from "node:module"
import { dirname, resolve } from "node:path"

const require = createRequire(import.meta.url)
const { version: typescriptVersion } = require("typescript/package.json")
const effectManifest = require.resolve("@effect/tsgo/package.json")
const effectCli = resolve(dirname(effectManifest), require(effectManifest).bin["effect-tsgo"])

// Require the engine explicitly so the wrapper cannot select a different lint backend.
require.resolve("oxlint-tsgolint/package.json")

function runEffectTool(args, stdio) {
  const { error, status } = spawnSync(process.execPath, [effectCli, ...args], { stdio })
  if (error) throw error
  if (status !== 0) process.exit(status ?? 1)
}

// The implicit `tsc` target may fall back to a supported version. Check the installed one.
runEffectTool([`tsc@${typescriptVersion}`, "--version"], ["ignore", "ignore", "inherit"])

runEffectTool(
  [
    "oxlint",
    "--type-aware",
    "--disable-nested-config",
    "-c",
    ".oxlintrc.effect.json",
    ...process.argv.slice(2),
  ],
  "inherit",
)
