#!/usr/bin/env bash
# Gate runner (layers L2-L5). Reads .guardrails/gates: "layer | name | phase | command" per line.
# phase: install | fast | full | scheduled. Commands run with bash from the repo root.
#   check.sh install     frozen installs and pinned tool installs (CI runs this first)
#   check.sh fast        local gates (format, lint, typecheck, boundaries, dead code, unit + property tests)
#   check.sh full        fast + full gates (integration, e2e, build): what CI runs
#   check.sh scheduled   scheduled gates only (mutation)
#   check.sh --list      print the gates
#   check.sh <phase> --only <name>[,<name>]
set -uo pipefail
ROOT=$(git rev-parse --show-toplevel 2>/dev/null || pwd)
cd "$ROOT" || exit 2
GATES=.guardrails/gates
[ -f "$GATES" ] || { echo "guardrails: $GATES missing; run the setup-guardrails skill" >&2; exit 2; }
PHASE=${1:-fast}
ONLY=""
[ "${2:-}" = "--only" ] && ONLY=",${3:-},"
case "$PHASE" in
  install) WANT=",install," ;; fast) WANT=",fast," ;; full) WANT=",fast,full," ;; scheduled) WANT=",scheduled," ;;
  --list) grep -vE '^[[:space:]]*(#|$)' "$GATES"; exit 0 ;;
  *) echo "usage: check.sh install|fast|full|scheduled|--list [--only name,...]" >&2; exit 2 ;;
esac
export NO_COLOR=1 FORCE_COLOR=0 CLICOLOR=0
trim() { sed -E 's/^[[:space:]]+//; s/[[:space:]]+$//'; }
LOG=$(mktemp -d)
trap 'rm -rf "$LOG"' EXIT
failed=() ran=0
while IFS= read -r line || [ -n "$line" ]; do
  case "$line" in ''|'#'*) continue ;; esac
  layer=$(printf '%s' "$line" | cut -d'|' -f1 | trim)
  name=$(printf '%s' "$line" | cut -d'|' -f2 | trim)
  phase=$(printf '%s' "$line" | cut -d'|' -f3 | trim)
  cmd=$(printf '%s' "$line" | cut -d'|' -f4- | trim)
  case "$WANT" in *",$phase,"*) ;; *) continue ;; esac
  if [ -n "$ONLY" ]; then case "$ONLY" in *",$name,"*) ;; *) continue ;; esac; fi
  ran=$((ran + 1))
  start=$(date +%s)
  if bash -c "$cmd" >"$LOG/$name.log" 2>&1; then
    printf 'PASS %-5s %-24s %3ss\n' "$layer" "$name" "$(( $(date +%s) - start ))"
  else
    printf 'FAIL %-5s %-24s %3ss  $ %s\n' "$layer" "$name" "$(( $(date +%s) - start ))" "$cmd"
    tail -n 40 "$LOG/$name.log" | sed 's/^/     | /'
    failed+=("$name")
  fi
done < "$GATES"
[ "$ran" -gt 0 ] || { echo "guardrails: no gates for phase $PHASE" >&2; exit 2; }
if [ ${#failed[@]} -gt 0 ]; then echo "guardrails: ${#failed[@]}/$ran gate(s) failed: ${failed[*]}" >&2; exit 1; fi
echo "guardrails: $ran/$ran gates passed ($PHASE)"
