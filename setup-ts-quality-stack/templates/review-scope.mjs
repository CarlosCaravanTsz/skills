import { execFileSync } from "node:child_process"

const documentation =
  /^(?:(?:[^/]+\/)*README\.md|(?:CHANGELOG|CONTRIBUTING)\.md|docs\/.+\.(?:md|rst|adoc))$/i

const gitOutput = { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }

/** @public Used by the consumer's GitHub Actions workflow. */
export function requiresIntegration(...revisions) {
  const changes = execFileSync(
    "git",
    ["diff", "--no-renames", "--name-only", "-z", ...revisions, "--"],
    gitOutput,
  )
  return changes.split("\0").some((file) => file && !documentation.test(file))
}

export function requiresIntegrationAfterMerge(base, head) {
  const merged = execFileSync("git", ["merge-tree", "--write-tree", base, head], gitOutput).trim()
  return requiresIntegration(base, merged)
}
