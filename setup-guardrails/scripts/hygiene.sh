#!/usr/bin/env bash
# Commit hygiene gate (layer L1). Portable: bash >= 3.2 + git. Config: .guardrails/config
#   hygiene.sh                 check the index (pre-commit hook)
#   hygiene.sh --range <base>  check commits <base>...HEAD (CI; hooks can be skipped)
# Rules: forbidden-file, token-budget, forward-only-migration, secret-scan, format.
set -uo pipefail
ROOT=$(git rev-parse --show-toplevel) || exit 2
cd "$ROOT" || exit 2
CONF=.guardrails/config
MODE=staged BASE=""
if [ "${1:-}" = "--range" ]; then MODE=range BASE=${2:?"--range needs a base ref"}; fi

conf() { # conf <key> <default>
  local v
  v=$(grep -E "^[[:space:]]*$1[[:space:]]*=" "$CONF" 2>/dev/null | tail -1 | sed -E 's/^[^=]*=[[:space:]]*//; s/[[:space:]]+$//')
  if [ -n "$v" ]; then printf '%s' "$v"; else printf '%s' "$2"; fi
}
MAX_TOKENS=$(conf max_tokens 5500)
MAX_BYTES=$((MAX_TOKENS * 4))
FORBIDDEN=$(conf forbidden '.env .env.* *.pem *.key *.p12 *.pfx id_rsa id_rsa.* id_ed25519 id_ed25519.* node_modules/ __pycache__/ .venv/ .DS_Store')
ALLOWED=$(conf allowed '.env.example .env.sample .env.template *.pub')
SIZE_IGNORE=$(conf size_ignore '*.lock package-lock.json pnpm-lock.yaml go.sum *.svg *.min.js *.min.css *.snap *.ipynb')
MIGRATIONS=$(conf migrations '')
MIG_IGNORE=$(conf migrations_ignore 'migration_lock.toml __init__.py _journal.json .keep .gitkeep')
SECRETS=$(conf secret_scan auto)
# format checks: format_check[.<suffix>] = <command>, format_glob[.<suffix>] = <globs>; one pair per stack
FORMAT_KEYS=$(grep -oE '^[[:space:]]*format_check(\.[A-Za-z0-9_-]+)?[[:space:]]*=' "$CONF" 2>/dev/null | sed -E 's/[[:space:]=]//g' | sort -u)
ALLOWLIST=.guardrails/size-allowlist

FAILS=0
fail() { FAILS=$((FAILS + 1)); printf 'guardrails: FAIL %s %s\n  fix: %s\n' "$1" "$2" "$3" >&2; }

# matches <path> "<globs>": "dir/" matches any path segment; other globs match the path or its basename.
matches() {
  local path=$1 base=${1##*/} p
  set -f
  for p in $2; do
    case "$p" in
      */) case "/$path" in */"$p"*) set +f; return 0 ;; esac ;;
      *) case "$path" in $p) set +f; return 0 ;; esac
         case "$base" in $p) set +f; return 0 ;; esac ;;
    esac
  done
  set +f
  return 1
}
in_dirs() { # in_dirs <path> "<dir prefixes>"
  local path=$1 d
  set -f
  for d in $2; do d=${d%/}; case "$path" in "$d"/*) set +f; return 0 ;; esac; done
  set +f
  return 1
}

if [ "$MODE" = staged ]; then
  DIFF="git diff --cached -M"
  BLOB() { git cat-file -s ":$1"; }
else
  git rev-parse --verify -q "$BASE" >/dev/null || { echo "guardrails: unknown base ref $BASE" >&2; exit 2; }
  DIFF="git diff -M $BASE...HEAD"
  BLOB() { git cat-file -s "HEAD:$1"; }
fi
CHANGED=$(mktemp); trap 'rm -f "$CHANGED"' EXIT
BINARY=$($DIFF --numstat --no-renames 2>/dev/null | awk -F'\t' '$1=="-" && $2=="-" {print $3}')

check_new() { # added, copied, modified or rename target
  local path=$1 size allowed
  if matches "$path" "$FORBIDDEN" && ! matches "$path" "$ALLOWED"; then
    fail forbidden-file "$path" "git rm --cached -- '$path' and add it to .gitignore (secrets live in the environment, examples in .env.example)"
  fi
  if ! matches "$path" "$SIZE_IGNORE" && ! printf '%s\n' "$BINARY" | grep -Fxq -- "$path"; then
    size=$(BLOB "$path" 2>/dev/null || echo 0)
    if [ "$size" -gt "$MAX_BYTES" ]; then
      allowed=$(awk -v p="$path" '$2==p {print $1}' "$ALLOWLIST" 2>/dev/null | tail -1)
      if [ -z "$allowed" ] || [ "$size" -gt "$allowed" ]; then
        fail token-budget "$path ($size bytes ~ $((size / 4)) tokens > $MAX_TOKENS)" "split it into a deep module with a small interface; legacy files listed in .guardrails/size-allowlist may only shrink"
      fi
    fi
  fi
  [ -f "$path" ] && printf '%s\0' "$path" >> "$CHANGED"
}
check_migration_edit() { # an existing file was modified, deleted or renamed away
  local path=$1
  [ -n "$MIGRATIONS" ] || return 0
  if in_dirs "$path" "$MIGRATIONS" && ! matches "$path" "$MIG_IGNORE"; then
    fail forward-only-migration "$path" "restore it (git checkout HEAD -- '$path' && git add -- '$path') and add a new migration instead"
  fi
}

while IFS= read -r -d '' status; do
  case "$status" in
    R*|C*) IFS= read -r -d '' old; IFS= read -r -d '' new
           case "$status" in R*) check_migration_edit "$old" ;; esac
           check_new "$new" ;;
    D)     IFS= read -r -d '' path; check_migration_edit "$path" ;;
    M|T)   IFS= read -r -d '' path; check_migration_edit "$path"; check_new "$path" ;;
    A)     IFS= read -r -d '' path; check_new "$path" ;;
    *)     IFS= read -r -d '' path ;;
  esac
done < <($DIFF --name-status -z)

for key in $FORMAT_KEYS; do
  cmd=$(conf "$key" '') glob=$(conf "format_glob${key#format_check}" '')
  [ -n "$cmd" ] && [ -n "$glob" ] || continue
  files=()
  while IFS= read -r -d '' f; do if matches "$f" "$glob"; then files+=("$f"); fi; done < "$CHANGED"
  [ ${#files[@]} -gt 0 ] || continue
  if [ "$MODE" = staged ] && [ -n "$(git diff --name-only -- "${files[@]}")" ]; then
    echo "guardrails: note: partially staged files are format-checked as they are in the worktree" >&2
  fi
  if ! bash -c "$cmd \"\$@\"" format "${files[@]}" >&2; then
    fail format "$key: ${#files[@]} file(s)" "run the formatter on the files above and stage the result"
  fi
done

if [ "$SECRETS" != off ]; then
  if command -v gitleaks >/dev/null 2>&1; then
    if [ "$MODE" = staged ]; then set -- git --staged; else set -- git "--log-opts=$BASE..HEAD"; fi
    if ! gitleaks "$@" --redact -v --no-banner --log-level warn --exit-code 1 >&2 2>&1; then
      fail secret-scan "gitleaks finding (above)" "remove and rotate the secret; for a false positive add a gitleaks:allow comment with a reason"
    fi
  elif [ "$MODE" = range ] || [ "$SECRETS" = required ]; then
    fail secret-scan "gitleaks not installed" "install gitleaks (see the CI template) or set secret_scan = off in $CONF"
  else
    echo "guardrails: note: gitleaks not installed locally; CI scans secrets" >&2
  fi
fi

if [ "$FAILS" -gt 0 ]; then echo "guardrails: $FAILS hygiene failure(s)" >&2; exit 1; fi
exit 0
