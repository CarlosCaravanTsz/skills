---
name: verify-allocation-journeys
description: Verify the allocation example through its Next.js page and Bun HTTP API when the split, its schema, or an adapter changes.
---

# Verify allocation journeys

## Launch

Run from the consumer root after `bun install --frozen-lockfile`. Start only the surfaces selected in
[the verification map](../../../VERIFICATION_MAP.md). Use separate local ports per run and synthetic
allocation values. Use the [web build and start commands](../../../README.md#web-allocation) or
the [API start command](../../../README.md#http-allocation).
Wait for Next.js readiness or the API's `api listening` log, depending on the surface.

## Doctor

For web, request the page at `/` and confirm HTTP 200. For the API, send GET `/allocate` and confirm
HTTP 404 with JSON `{"error":"NotFound"}`; the allocation route accepts POST. Confirm both
addresses were assigned to this run before sending fixture traffic.

## Drive

Use [the allocation feature](./features/allocation.md) for the exact observable outcomes and
the existing Playwright or HTTP harness. Run `bun run test:integration` for the durable API assertion.

## Evidence

Record the tested commit, selected surfaces and rationale, fixture, command, expected result, and
observed result. Follow the project's [persistent evidence convention](../../../README.md#verification-journeys).
For web, inspect the screenshot from the run that asserted the text. For HTTP, retain status and
JSON. Deliver the diff, checks and artifact links using the [reviewer handoff](../../../VERIFICATION_MAP.md#reviewer-handoff).
When publishing a PR with screenshots, follow the map's [publishing instructions](../../../VERIFICATION_MAP.md#publish-screenshots-in-a-pr).

## Cleanup

Stop the web and API processes started in launch. For this example the fixture is a request and no
database is created. Reopen the screenshot or response from its retained location after shutdown.
Confirm the consumer worktree is still clean before using the evidence for review.
