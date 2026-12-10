#!/usr/bin/env bash
# Record every tracked file over the token budget in .guardrails/size-allowlist ("<bytes> <path>").
# Run once when adopting L1 on a legacy repo; afterwards those files may only shrink.
set -euo pipefail
ROOT=$(git rev-parse --show-toplevel); cd "$ROOT"
max=$(( $(sed -n 's/^[[:space:]]*max_tokens[[:space:]]*=[[:space:]]*//p' .guardrails/config 2>/dev/null | tail -1 | grep -E '^[0-9]+$' || echo 5500) * 4 ))
out=.guardrails/size-allowlist
tmp=$(mktemp)
grep -E '^#' "$out" 2>/dev/null > "$tmp" || true
git ls-files -z | while IFS= read -r -d '' f; do
  [ -f "$f" ] || continue
  s=$(wc -c < "$f" | tr -d ' ')
  if [ "$s" -gt "$max" ] && grep -Iq . "$f" 2>/dev/null; then printf '%s %s\n' "$s" "$f"; fi
done | sort -k2 >> "$tmp"
mv "$tmp" "$out"
echo "$(grep -vc '^#' "$out" || true) file(s) over $max bytes recorded in $out"
