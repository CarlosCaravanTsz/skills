#!/usr/bin/env bash
# Source checks for saas-ui-audit. Prints "<ID> PASS" or "<ID> FAIL" followed by file:line hits.
# Usage: bash grep-checks.sh <file-or-dir> [...]   (pass the files/dirs you wrote; skip components/ui)
#        UI_LIB=reui|heroui|ui-sdk|effect-ui bash grep-checks.sh ...   (default: detected from imports)
# Covers JSX (className=), Vue/Svelte/HTML (class=), and Effect UI builders (h.div.class("..."), .attr(...)).
# Requires ripgrep (rg). Exit code = number of failed IDs (0 = all pass).
set -u
if ! command -v rg >/dev/null; then echo "rg not found: install ripgrep" >&2; exit 99; fi
[ $# -gt 0 ] || { echo "usage: bash grep-checks.sh <paths...>" >&2; exit 98; }
fails=0
nocomment() { rg -v ':[0-9]+:\s*(//|/\*|\*(\s|/|$)|\{/\*)'; }
check() { # id, description, pattern, [extra rg args]
	local id="$1" desc="$2" pat="$3"; shift 3
	local hits
	hits=$(rg -nH --no-heading -g '*.{ts,tsx,js,jsx,mjs,css,mdx,vue,svelte,html}' -g '!**/components/ui/**' -g '!**/design-theme.css' "$@" -e "$pat" "${PATHS[@]}" 2>/dev/null | nocomment)
	if [ -n "$hits" ]; then echo "$id FAIL $desc"; echo "$hits" | head -20 | sed 's/^/    /'; fails=$((fails+1)); else echo "$id PASS $desc"; fi
}
PATHS=("$@")
lib="${UI_LIB:-}"
if [ -z "$lib" ]; then
	if rg -q -e "from ['\"]effect/ui" "${PATHS[@]}" 2>/dev/null; then lib=effect-ui
	elif rg -q -e "from ['\"]@ui-sdk/" "${PATHS[@]}" 2>/dev/null; then lib=ui-sdk
	elif rg -q -e "from ['\"]@heroui" "${PATHS[@]}" 2>/dev/null; then lib=heroui
	else lib=reui; fi
fi
echo "info library: $lib"
PALETTE='red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone'
check TOK-1 "no raw Tailwind palette colors (use DESIGN.md tokens)" "\b(bg|text|border|ring|fill|stroke|from|to|via|outline|divide)-($PALETTE)-[0-9]{2,3}\b"
check TOK-2 "no hex/rgb/hsl literals in components" "((className|class|style|:style)=|\.(class|style|attr|attrs)\().*(#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\()" -g '!*.css'
check TOK-3 "no arbitrary radius" "rounded(-[a-z]+)?-\[[0-9.]+(px|rem)\]"
check MOT-1 "no transition-all" "transition-all|transition: *all\b"
check MOT-2 "interaction durations within 0-250ms" "duration-([3-9][0-9]{2}|[1-9][0-9]{3,})\b|duration-\[|\b([3-9][0-9]{2}|[1-9][0-9]{3,})ms\b"
check MOT-3 "no bounce or overshoot easing" "animate-bounce|bounce: *[0-9.]*[1-9]|\bback(In|Out|InOut)\b|\banticipate\b|cubic-bezier\([^)]*,\s*1\.[0-9]*[1-9]"
check MOT-4 "no layout-property animation" "transition-\[[^]]*\b(width|height|top|left|right|bottom|margin|padding)\b|(initial|animate|exit)=\{\{[^}]*\b(width|height|top|left|margin|padding)\b"
check VIS-1 "no gradient text" "bg-clip-text|background-clip: *text"
check VIS-2 "no decorative gradients" "bg-(linear|radial|conic|gradient)-|linear-gradient\(|radial-gradient\(" -g '!**/chart*'
check VIS-3 "no glow shadows" "shadow-\[0_0_|shadow-($PALETTE|primary|accent)-|drop-shadow-\[0_0_|0 0 [0-9]+px [^)]*(rgba?\(|#)"
check VIS-4 "no one-sided accent stripe on boxes" "\bborder-(l|r|s|e)-(2|4|8|\[)[^\"']*rounded|rounded[^\"']*\bborder-(l|r|s|e)-(2|4|8|\[)"
check VIS-5 "no glass blur as decoration" "backdrop-blur-(md|lg|xl|2xl|3xl)"
check LAY-2 "h-dvh instead of h-screen" "\bh-screen\b|\bmin-h-screen\b"
check LAY-3 "no arbitrary z-index" "\bz-\[[0-9]+\]"
# LAY-4: every library: views render a data grid component, never raw table markup; Select, never a native select.
# Only the grid component file may emit <table> (ReUI components/reui/data-grid*, the DataGrid template).
check LAY-4 "no raw table/select in views (use the data grid / Select)" "<table\b|\bh\.table\b|<select\b|\bh\.select\b" -g '!**/*[Dd]ata[Gg]rid*' -g '!**/*data-grid*'
if [ "$lib" = ui-sdk ] || [ "$lib" = effect-ui ]; then
	ROLES='listbox|menu|menubar|dialog|alertdialog|tablist|switch|slider|radiogroup|toolbar|tree|combobox'
	check HL-1 "no hand-rolled ARIA roles the library ships" "role=[\"'{]*($ROLES)[\"'}]|attr\(\s*[\"']role[\"'],\s*[\"']($ROLES)[\"']"
	check HL-2 "import from public entries only" "from [\"']@ui-sdk/(react|vue|svelte|solid|web|angular)[\"']|@ui-sdk/core/internal|effect/ui/(kit/|html/)?internal"
fi
check A11Y-4 "no outline removal without focus-visible style" '^(?!.*focus-visible).*outline-none' --pcre2
check TYP-2 "no placeholder copy" "lorem ipsum|John Doe|Jane Doe|foo@bar|example@example" -i
# MOT-5: custom keyframes must respect reduced motion
kf=$(rg -l -g '*.css' -e '@keyframes' "${PATHS[@]}" 2>/dev/null)
bad=""; for f in $kf; do rg -q 'prefers-reduced-motion' "$f" || bad="$bad $f"; done
if [ -n "$bad" ]; then echo "MOT-5 FAIL @keyframes without prefers-reduced-motion"; for f in $bad; do echo "    $f"; done; fails=$((fails+1)); else echo "MOT-5 PASS custom keyframes respect reduced motion"; fi
exit $fails
