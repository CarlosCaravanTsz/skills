#!/usr/bin/env node

import { spawnSync } from "node:child_process"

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

const [runner, mode, pr, ...extra] = process.argv.slice(2)
if (!runner || !["fast", "full"].includes(mode) || pr?.startsWith("-") || extra.length)
  fail("Usage: node scripts/review-ready.mjs <package manager> <fast|full> [PR number or URL]")

const checkedHead = cleanHead()
run(runner, ["run", mode === "fast" ? "check:fast" : "check"])

const lookup = ["pr", "view", "--json", "headRefOid,isDraft,state,url"]
if (pr) lookup.push(pr)
const published = JSON.parse(run("gh", lookup, true))
if (cleanHead() !== checkedHead)
  fail("Local HEAD moved during verification. Run review:ready again for the current commit.")
if (published.headRefOid !== checkedHead)
  fail("The published PR head differs from the verified commit. Push the commit or select its PR.")
if (published.state !== "OPEN" || !published.url)
  fail("Review requires an open GitHub pull request.")
if (published.isDraft) run("gh", ["pr", "ready", published.url])
else console.log("The verified PR is already ready for review.")
