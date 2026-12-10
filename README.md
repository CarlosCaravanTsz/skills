# Skills

Skills for a TypeScript-native-first Software Factory, SaaS UI design, and product media in the age of AI.

## Engineering

- **setup-guardrails**: sets up or audits automated repo guardrails (commit hygiene, lint/type/boundary gates, tests, supply chain, CI) matched to the stack (TS/JS with Node or Bun, Python, Go, Rust, and extensible to other stacks) using a single `.guardrails/gates` source of truth locally and in CI. Generalizes `setup-ts-quality-stack` beyond TypeScript.
- **setup-ts-quality-stack**: scaffolds a new Bun + Turborepo monorepo (`apps/web`, `apps/api`, `packages/core`, `packages/ui`) or retrofits an existing repo with the automated quality stack for Effect-based projects:
  - formatting (oxfmt) and type-aware linting (oxlint);
  - deep-module boundaries with dependency-cruiser, where `package.json#exports` is the public API;
  - dead-code detection (knip) and a 5.5k-token file-size guard;
  - pre-commit hooks that check the staged content, and a pre-push hook;
  - property-based (fast-check) and mutation (Stryker) testing;
  - Turbo caching and CI.

  `CODING_STANDARDS.md` is reserved for judgement rules.
- **software-factory**: shared vocabulary for designing a software factory — its tasks, triggers, runs, runners, ticket trackers, git hosts, and observability platforms.

## Design (SaaS UI)

Six composable skills for building SaaS interfaces with one component library per project (`DESIGN.md` > library skill > `saas-ui-audit`):

- **saas-ui-kickoff**: captures taste from 3–5 references (or the `saas-premium` preset, or a user design system) into a linted `DESIGN.md`, picks the component library by stack and ReUI `<base>-<variant>` style, generates theme CSS, and optionally proposes 2–3 key-view compositions.
- **reui-saas**: builds and evolves SaaS screens with ReUI (MCP-first workflow, `@reui` registry, archetype mapping, and proactive interactive XP composition) adapted to `DESIGN.md` tokens.
- **heroui-saas**: builds SaaS screens with HeroUI v3 and HeroUI Pro mapped to product archetypes and `DESIGN.md` tokens.
- **ui-sdk-saas**: builds SaaS screens with headless UI SDK (`@ui-sdk/*`) plus TanStack Table v9 data-grid, shell, and `--ds-*` CSS templates.
- **effect-ui-saas**: builds SaaS screens with Effect UI (`effect/ui` + `effect/ui/kit`, Elm-style Model/update/Commands) plus shell, VirtualGrid, and `--ds-*` CSS templates.
- **saas-ui-audit**: runs Playwright desktop/mobile light/dark screenshots and binary anti-slop checks (`PASS`/`FAIL` per ID, max 2 fix rounds) across all supported libraries.

## Media

- **saas-promo-video**: builds SaaS promo, launch, teaser, or feature videos in code — measures reference videos, writes a checked `beats.json` beat sheet, rebuilds hero UI with clean fake data, renders with HyperFrames (or Remotion), and gates the MP4 with frame-level QA and a critical rubric.

