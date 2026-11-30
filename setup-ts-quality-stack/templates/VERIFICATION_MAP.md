# Verification map

Maintain this index by user-visible behavior. Link each entry to the exact launch, doctor, fixture,
drive, assertion, evidence and cleanup steps in the generated project skill or existing runbook.

## Journeys

Keep only the entries that describe this project. The scaffold starts with two journeys in the
[pstack-generated allocation skill](./.agents/skills/verify-allocation-journeys/SKILL.md).

| Journey | Public entry and outcome | Supporting code and inputs | Run and evidence |
| --- | --- | --- | --- |
| WEB-ALLOCATE | Web `/` shows `34 / 33 / 33` | `apps/web/app/page.tsx`, `packages/ui/src/`, allocation in `packages/core/src/` | [Playwright and screenshot](./README.md#web-allocation) |
| API-ALLOCATE | HTTP `POST /allocate` returns `200` and `{"parts":[34,33,33]}` | `apps/api/src/`, allocation schema and implementation in `packages/core/src/` | [HTTP evidence and integration test](./README.md#http-allocation) |

Add the main user entry points as they become available. Include any needed state, test account or data
fixture in the linked recipe.

## Select for a diff

1. Compare the branch with its base. Start with changed routes, commands and jobs, then follow the code and
   data they consume. Follow changes in shared packages, schemas, config or migrations downstream to each
   observable behavior they can affect. In the scaffold, a change to the allocation algorithm can affect
   both journeys even when neither application changes.
2. Choose the journeys and invariants that exercise those outcomes. Extend the map when the change exposes
   a new behavior or dependency. Note any unexercised path and its reason, including a missing precondition.
3. Describe the selection in the PR with the changed behavior, the diff's direct or indirect effect,
   and the journey and property IDs or links. For a change with no behavioral impact, record the reason.

## Formal verification

Index applicable invariants here. Link each property to its verification recipe and record the implemented
guarantee, supporting code, assumptions, scope and reproducible command. Select the entry when a change
touches its implementation or assumptions. Add an entry when introducing a new high-impact guarantee.

The scaffold includes [ALLOC-001, allocation conservation](./docs/formal-verification.md#allocation-conservation).

## Evidence

Use isolated test data. For each attempted journey, record:

- Tested commit SHA, journey ID, environment and test fixture. Use the commit being reviewed for final proof.
- Entry point, command or user actions, expected result, observed result and pass, fail or blocked status.
- A screenshot of a verified visual state or a short video of a verified interaction, captured in the same
  Playwright run. Inspect the artifact and record what it shows. Close the browser context to finalize video.
- For an API, the request and the observed HTTP status and response. Include any relevant observable side
  effects in the evidence.
- Stable artifact location accessible to reviewers. Keep files outside disposable checkouts, test data and
  browser directories. If the environment itself is temporary, transfer the evidence to persistent storage
  before closing it. Check that the retained files can still be opened after teardown. Remove credentials
  and sensitive fixture data before sharing.

For a durable regression, link the automated test and the CI command that exercises the assertion. Keep
the review artifact linked when it helps a reviewer inspect the behavior.

### Publish screenshots in a PR

When a Playwright journey produces screenshots for a GitHub PR, upload the inspected images as GitHub
attachments and embed them in the PR description using `![descriptive alt text](attachment URL)`.
Use the GitHub editor or `gh pr edit --attach` when supported. Before requesting review, read back the
published description and confirm it embeds the screenshots from the tested revision. Include the tested
SHA and link the CI artifact when available. If publication fails, record the evidence as pending and
explain the blocker.

## Reviewer handoff

Record the project's reviewer routes here or link to existing configuration. Name the reviewer or review
tool, the changes it covers, and how to provide the review packet. Use the consumer's chosen providers.

For a non-trivial change, run the configured adversarial reviews before requesting PR review. Give reviewers
the base and tested head, the diff, the selection and its rationale, check commands and results, and links
to the relevant evidence. Summarize findings and their disposition in the PR. Record any unavailable reviewer
or missing evidence in the handoff.

After corrections, reassess the diff and rerun affected checks and journeys. Replace affected evidence with
observations for the corrected head, and identify earlier evidence that still applies and why. Send the
updated packet for a second round when the prior review found a blocker or the corrections are substantial.
Resolve blocking findings before requesting PR review.
In the GitHub scaffold, push the clean commit and use
[`review:ready fast` or `review:ready full`](./README.md#commits-and-review) to certify the selected suite
before marking the draft ready.
