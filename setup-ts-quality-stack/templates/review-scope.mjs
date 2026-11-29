import { execFileSync } from "node:child_process"

const documentation =
  /^(?:(?:[^/]+\/)*README\.md|(?:CHANGELOG|CONTRIBUTING)\.md|docs\/.+\.(?:md|rst|adoc))$/i

export function requiresIntegration(...revisions) {
  const changes = execFileSync(
    "git",
    ["diff", "--no-renames", "--name-only", "-z", ...revisions, "--"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  )
  return changes.split("\0").some((file) => file && !documentation.test(file))
}
