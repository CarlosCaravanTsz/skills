#!/usr/bin/env bash
# Self-test for the kit scripts: builds a throwaway repo, installs, probes, reruns.
#   bash tests/selftest.sh     (from the skill folder; needs git and bash)
set -euo pipefail
SKILL=$(cd "$(dirname "$0")/.." && pwd)
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
cd "$T"; git init -q repo; cd repo
git config user.email t@guardrails.invalid; git config user.name selftest; git config commit.gpgsign false
mkdir -p db/migrations src; printf -- '-- init\n' > db/migrations/0001_init.sql; printf 'ok\n' > src/a.txt
git add -A; git commit -qm init
fail() { echo "selftest FAIL: $*"; exit 1; }
bash "$SKILL/scripts/install.sh" "$SKILL" . >/dev/null
sed -i.bak 's|^migrations =.*|migrations = db/migrations|' .guardrails/config && rm .guardrails/config.bak
mkdir -p .githooks; cp "$SKILL/templates/hooks/githooks-pre-commit" .githooks/pre-commit; chmod +x .githooks/pre-commit
git config core.hooksPath .githooks
python3 "$SKILL/scripts/detect.py" . | grep -q '"hook_runner": "custom"' || fail "detect hook_runner"
python3 "$SKILL/scripts/detect.py" . | grep -q '"db/migrations"' || fail "detect migrations"
git add -A; git commit -qm "guardrails" || fail "clean commit blocked"
out=$(bash .guardrails/probe.sh 2>&1) || { echo "$out"; fail "probe"; }
echo "$out" | grep -q "probes: 6 ok, 0 wrong" || { echo "$out"; fail "probe count"; }
bash "$SKILL/scripts/install.sh" "$SKILL" . | grep -q "nothing changed" || fail "install not idempotent"
printf 'X=1\n' > .env; git add -f .env; git commit -qm leak --no-verify
bash .guardrails/hygiene.sh --range HEAD~1 >/dev/null 2>&1 && fail "range mode missed .env"
git reset -q --hard HEAD~1
printf '\n-- edit\n' >> db/migrations/0001_init.sql; git commit -qam edit --no-verify
SECRETS_OUT=$(bash .guardrails/hygiene.sh --range HEAD~1 2>&1) && fail "range mode missed migration edit"
echo "$SECRETS_OUT" | grep -q "FAIL forward-only-migration" || fail "wrong rule for migration edit"
echo "selftest ok"
