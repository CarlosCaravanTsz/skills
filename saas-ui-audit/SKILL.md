---
name: saas-ui-audit
description: Use after building or changing a SaaS view: runs the app, takes Playwright screenshots (desktop and mobile, light and dark), and checks them and the source against a binary anti-slop checklist; outputs PASS/FAIL per ID and fixes failures in at most 2 rounds.
---

# SaaS UI audit

Precedence: `DESIGN.md` > library skill (`reui-saas` / `heroui-saas` / `ui-sdk-saas` / `effect-ui-saas`) > this checklist. When DESIGN.md explicitly allows something a check bans (e.g. weights above 600), mark that ID `N/A (DESIGN.md)`. Motion default for app UI: 150–250ms.

## Requirements

| Item | Value |
| --- | --- |
| Node | ≥ 20 (tested 24.22.1) |
| Playwright | 1.65.2 + Chromium |
| ripgrep | `rg --version` |
| App | runs locally (`npm run dev` or `npm run build && npm start`) |

## Step 1. Install the tools (once per repo)

```bash
mkdir -p .ui-audit && cp <this skill>/scripts/{screenshot.mjs,check-report.mjs,grep-checks.sh,package.json} .ui-audit/
(cd .ui-audit && npm install && npx playwright install chromium)
grep -qx '.ui-audit/' .gitignore || echo '.ui-audit/' >> .gitignore
```

Verify: `(cd .ui-audit && npx playwright --version)` prints `Version 1.65.2`.

## Step 2. Run the app and capture

```bash
[ -f .ui-audit/server.pid ] && kill "$(cat .ui-audit/server.pid)" 2>/dev/null   # stop the previous round's server
npm run build
(node_modules/.bin/next start -p 3100 > .ui-audit/server.log 2>&1 & echo $! > .ui-audit/server.pid)
npx -y wait-on@8 -t 60000 http://localhost:3100
node .ui-audit/screenshot.mjs --url http://localhost:3100 --routes /,/<view> --out .ui-audit/shots --themes light,dark
```

- Start the server binary directly (Next: `node_modules/.bin/next start`, Vite: `node_modules/.bin/vite preview --port 3100`), not through `npm start`: `$!` must be the server's PID so `kill` stops it. A server left from a previous round keeps port 3100 and serves the old build; the symptom is RUN-1 "500" errors and missing CSS.
- `tail .ui-audit/server.log` must not show `EADDRINUSE`.

- `--themes light` only if DESIGN.md has no `dark-*` tokens.
- Optional flags (propose mode, state shots): `--viewports desktop` (or `mobile`; default both), `--full 0` (viewport-sized shot), `--click '<playwright selector>'` (clicked after load, e.g. `'role=tab[name="Board"]'` or a row that opens a sheet).
- `--theme-key` = the localStorage key of the theme switcher (`theme` for next-themes).
- Output: `<route>-{desktop,mobile}-{light,dark}.png` + `report.json`. Exit 1 = a page failed to load: fix that first.

## Step 3. Check

```bash
node .ui-audit/check-report.mjs .ui-audit/shots/report.json
bash .ui-audit/grep-checks.sh <files and folders you wrote or changed>
```

`grep-checks.sh` detects the library from imports (`effect/ui` → effect-ui, `@ui-sdk/` → ui-sdk, `@heroui` → heroui, else reui) and prints `info library: <lib>`; override with `UI_LIB=<lib>`. It scans JSX `className=`, `class=` (Vue/Svelte/HTML) and Effect UI builders (`.class("…")`, `.style(…)`, `.attr(…)`). LAY-4 fails native `<table>`/`h.table` in views for every library; files named `*DataGrid*`/`*data-grid*` (the grid component) are skipped. For ui-sdk and effect-ui, HL-1/HL-2 also run.

Screenshots are `fullPage`: sticky or fixed sidebars end at the viewport height in the image. That is a capture artifact, not a layout bug.

`info` lines are not failures: `transition: all` inside library primitives (shadcn `button`, `tabs`) is the library's choice; owned code is covered by grep MOT-1.

Then open every PNG and answer the visual IDs (V-*) in [references/checklist.md](references/checklist.md) with yes/no. Each ID's rule, source and fix are in that file.

## Step 4. Fix, max 2 rounds

1. Fix every FAIL at its source: token in DESIGN.md → regenerate theme; component code → edit; block code you installed → edit the copy in your repo (never `node_modules`).
2. Re-run steps 2–3.
3. After round 2, stop. List what still fails with file:line and why.

Never weaken a check to make it pass. A FAIL that DESIGN.md explicitly allows becomes `N/A (DESIGN.md: <quote>)`.

## Step 5. Report

Use this exact block:

```
UI audit: <view> | round <n>/2
Screens: <list of PNG paths>
PASS: <IDs>
FAIL: <ID: file:line or screen, reason>
N/A: <ID: reason>
Fixed this round: <ID: what changed>
```

Done when every ID is PASS or N/A, or 2 rounds are used and the remaining FAILs are listed. Then stop the server: `kill "$(cat .ui-audit/server.pid)"`.
