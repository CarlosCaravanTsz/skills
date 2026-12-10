#!/usr/bin/env bash
# Install or upgrade the guardrails kit in a repo. Idempotent: rerunning changes nothing.
#   install.sh <skill-dir> [repo-root]
# Owned files (overwritten on upgrade): .guardrails/{hygiene,check,probe,size-ratchet}.sh, .guardrails/VERSION
# Repo files (created once, never overwritten): .guardrails/config, .guardrails/gates, .guardrails/size-allowlist
set -euo pipefail
SKILL=$(cd "${1:?usage: install.sh <skill-dir> [repo-root]}" && pwd)
ROOT=$(cd "${2:-.}" && git rev-parse --show-toplevel)
VERSION=$(sed -n 's/^[[:space:]]*version:[[:space:]]*//p' "$SKILL/SKILL.md" | head -1)
G="$ROOT/.guardrails"
mkdir -p "$G"
changed=0
put() { # put <src> <dst> <owned|seed>
  if [ ! -f "$2" ]; then cp "$1" "$2"; echo "created  ${2#$ROOT/}"; changed=1
  elif [ "$3" = owned ] && ! cmp -s "$1" "$2"; then cp "$1" "$2"; echo "updated  ${2#$ROOT/}"; changed=1
  else echo "kept     ${2#$ROOT/}"; fi
}
for f in hygiene.sh check.sh probe.sh size-ratchet.sh; do put "$SKILL/scripts/$f" "$G/$f" owned; chmod +x "$G/$f"; done
put "$SKILL/templates/guardrails/config" "$G/config" seed
put "$SKILL/templates/guardrails/size-allowlist" "$G/size-allowlist" seed
[ -f "$G/gates" ] || { printf '# layer | name | phase | command   (phase: install | fast | full | scheduled)\n' > "$G/gates"; echo "created  .guardrails/gates"; changed=1; }
if [ "$(cat "$G/VERSION" 2>/dev/null)" != "$VERSION" ]; then printf '%s\n' "$VERSION" > "$G/VERSION"; echo "version  $VERSION"; changed=1; fi
[ "$changed" -eq 0 ] && echo "guardrails kit already at $VERSION; nothing changed"
exit 0
