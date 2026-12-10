#!/usr/bin/env bash
# Prove the guardrails bite. Works on a throwaway copy; the repo itself is not modified.
#   probe.sh            hook probes: .env, token budget, migration edit, control commit
#   probe.sh --gates    also run "check.sh fast" in the repo
# Exit 0 only when every probe behaved as expected.
set -uo pipefail
ROOT=$(git rev-parse --show-toplevel) || exit 2
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
R="$TMP/repo"
git clone -q --no-hardlinks "$ROOT" "$R" || exit 2
# overlay uncommitted setup work so probes see the current state
(cd "$ROOT" && git ls-files -m -o --exclude-standard -z) | while IFS= read -r -d '' f; do
  [ -f "$ROOT/$f" ] || continue
  mkdir -p "$R/$(dirname "$f")" && cp -p "$ROOT/$f" "$R/$f"
done
cd "$R" || exit 2
# reuse installed dependencies (ignored, so not cloned) for hook runners and formatters
(cd "$ROOT" && find . -maxdepth 3 \( -name node_modules -o -name .venv \) -type d -prune -print) | while IFS= read -r d; do
  [ -e "$R/$d" ] || ln -s "$ROOT/$d" "$R/$d"
done
git config user.email probe@guardrails.invalid; git config user.name guardrails-probe; git config commit.gpgsign false
git add -A >/dev/null 2>&1; git commit -qm "probe baseline" --no-verify >/dev/null 2>&1
CONF=.guardrails/config
conf() { grep -E "^[[:space:]]*$1[[:space:]]*=" "$CONF" 2>/dev/null | tail -1 | sed -E 's/^[^=]*=[[:space:]]*//; s/[[:space:]]+$//'; }

# The hook runner must call hygiene.sh. Install it in the copy and commit through it.
HOOK=none
if [ -f lefthook.yml ] || [ -f .lefthook.yml ]; then HOOK=lefthook
elif [ -f .pre-commit-config.yaml ]; then HOOK=pre-commit
elif [ -d .husky ]; then HOOK=husky
elif [ -f .githooks/pre-commit ]; then HOOK=githooks; fi
case "$HOOK" in
  lefthook) (lefthook install >/dev/null 2>&1 || npx --no-install lefthook install >/dev/null 2>&1) ;;
  pre-commit) for runner in "prek" "uv run prek" "pre-commit" "uv run pre-commit" "uvx pre-commit"; do
                $runner install >/dev/null 2>&1 && break
              done ;;
  husky) git config core.hooksPath .husky/_ 2>/dev/null; [ -d .husky/_ ] || git config core.hooksPath .husky ;;
  githooks) git config core.hooksPath .githooks ;;
esac
HOOKS_DIR=$(git rev-parse --git-path hooks); HP=$(git config core.hooksPath || true); [ -n "$HP" ] && HOOKS_DIR=$HP
if [ -x "$HOOKS_DIR/pre-commit" ]; then VIA=hook; else VIA=script; fi

pass=0 bad=0
attempt() { # attempt <expect: block|allow> <rule> <label>
  local out rc
  if [ "$VIA" = hook ]; then out=$(git commit -qm "probe $3" 2>&1); rc=$?
  else out=$(bash .guardrails/hygiene.sh 2>&1); rc=$?; fi
  if [ "$1" = block ] && [ $rc -ne 0 ] && printf '%s' "$out" | grep -q "FAIL $2"; then
    pass=$((pass + 1)); echo "ok    blocks $3 ($2)"
  elif [ "$1" = allow ] && [ $rc -eq 0 ]; then
    pass=$((pass + 1)); echo "ok    allows $3"
  else
    bad=$((bad + 1)); echo "WRONG expected $1 for $3 (exit $rc)"; printf '%s\n' "$out" | tail -n 15 | sed 's/^/      | /'
  fi
  git reset -q --hard HEAD; git clean -qfd
}
echo "probing via $VIA ($HOOK)"
printf 'SECRET_VALUE=probe\n' > .env; git add -f .env; attempt block forbidden-file ".env"
printf 'EXAMPLE=\n' > .env.example; git add .env.example; attempt allow forbidden-file ".env.example"
MAXT=$(conf max_tokens); MAXT=${MAXT:-5500}
awk -v n=$((MAXT * 4 / 60 + 10)) 'BEGIN { for (i = 0; i < n; i++) printf "probe line %06d abcdefghijklmnopqrstuvwxyz0123456789abcdefghij\n", i }' > guardrails-probe-big.txt
git add guardrails-probe-big.txt; attempt block token-budget "a $((MAXT * 4 + 600))-byte file"
MIG=$(conf migrations); MIGDIR=${MIG%% *}
if [ -z "$MIGDIR" ]; then
  echo "skip  forward-only-migration: no migrations configured"
else
  old=$(git ls-files -- "$MIGDIR" | grep -vE '(^|/)\.[^/]*$|(__init__\.py|migration_lock\.toml|_journal\.json)$' | head -1)
  if [ -z "$old" ]; then
    mkdir -p "$MIGDIR"; old="$MIGDIR/00000000_guardrails_probe.sql"; printf -- '-- probe\n' > "$old"
    git add "$old"; git commit -qm "probe migration" --no-verify
  fi
  printf '\n-- edited by probe\n' >> "$old"; git add "$old"; attempt block forward-only-migration "edit of committed migration $old"
  newm="$MIGDIR/99999999_guardrails_probe_new.sql"; printf -- '-- new\n' > "$newm"; git add "$newm"; attempt allow forward-only-migration "new migration"
fi
printf 'ok\n' > guardrails-probe-ok.txt; git add guardrails-probe-ok.txt; attempt allow - "a small new file"

if [ "${1:-}" = "--gates" ]; then
  echo "running check.sh fast in $ROOT"
  if (cd "$ROOT" && bash .guardrails/check.sh fast); then pass=$((pass + 1)); else bad=$((bad + 1)); fi
fi
echo "probes: $pass ok, $bad wrong"
if [ "$VIA" = script ]; then echo "WRONG no executable pre-commit hook in the copy; wire hygiene.sh into the hook runner"; exit 1; fi
[ "$bad" -eq 0 ]
