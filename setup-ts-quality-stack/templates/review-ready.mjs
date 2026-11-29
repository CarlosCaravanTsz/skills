#!/usr/bin/env node

import { spawnSync } from "node:child_process"
import { parseArgs } from "node:util"

import { requiresIntegrationAfterMerge } from "./review-scope.mjs"

function fail(message) {
  console.error(message)
  process.exit(1)
}

function run(command, args, capture = false) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    stdio: capture ? ["ignore", "pipe", "inherit"] : "inherit",
  })
  if (result.error) fail(result.error.message)
  if (result.status !== 0) process.exit(result.status ?? 1)
  return result.stdout
}

function cleanHead() {
  if (
    run("git", ["status", "--porcelain", "--untracked-files=all", "--ignore-submodules=none"], true)
  )
    fail("Review requires a clean worktree. Commit the changes you want to review first.")
  return run("git", ["rev-parse", "--verify", "HEAD"], true).trim()
}

function permitsFast(pr, head) {
  if (pr.labels.some(({ name }) => name.toLowerCase() === "ci:integration")) return false
  if (!/^[a-f0-9]{40}$/i.test(pr.baseRefOid)) return false
  try {
    return !requiresIntegrationAfterMerge(pr.baseRefOid, head)
  } catch {
    // Missing bases, merge conflicts and older Git versions cannot establish a fast-only diff.
    return false
  }
}

function verifiedPR(selector, head, mode) {
  const lookup = ["pr", "view", "--json", "baseRefOid,headRefOid,isDraft,labels,state,url"]
  if (selector) lookup.push(selector)
  const pr = JSON.parse(run("gh", lookup, true))
  if (pr.state !== "OPEN" || !pr.url) fail("Review requires an open GitHub pull request.")
  if (pr.headRefOid !== head)
    fail(
      "The published PR head differs from the verified commit. Push the commit or select its PR.",
    )
  if (mode === "fast" && !permitsFast(pr, head))
    fail("This PR requires the full verification suite. Run review:ready full.")
  return pr
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { reviewer: { type: "string" } },
})
const [runner, mode, selector] = positionals
if (
  !runner ||
  !["fast", "full"].includes(mode) ||
  selector?.startsWith("-") ||
  positionals.length > 3
)
  fail("Usage: node scripts/review-ready.mjs <package manager> <fast|full> [PR] [--reviewer login]")

const checkedHead = cleanHead()
const initial = verifiedPR(selector, checkedHead, mode)
run(runner, ["run", mode === "fast" ? "check:fast" : "check"])

const published = verifiedPR(initial.url, checkedHead, mode)
if (cleanHead() !== checkedHead)
  fail("Local HEAD moved during verification. Run review:ready again for the current commit.")
if (published.isDraft) run("gh", ["pr", "ready", published.url])
if (values.reviewer) run("gh", ["pr", "edit", published.url, "--add-reviewer", values.reviewer])
else if (!published.isDraft) console.log("The verified PR is already ready for review.")
