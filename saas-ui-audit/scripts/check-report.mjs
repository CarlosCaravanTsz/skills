#!/usr/bin/env node
// Turn screenshot.mjs report.json into PASS/FAIL per rendered-check ID.
// Usage: node check-report.mjs ui-audit/report.json [--max-fonts 2] [--allow-weights-above-600]
// Exit code = number of failed IDs.
import { readFileSync } from "node:fs";

const [file, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(`--${k}`); return i >= 0 ? rest[i + 1] ?? true : d; };
const maxFonts = Number(opt("max-fonts", 2));
const allowHeavy = rest.includes("--allow-weights-above-600");
const { shots } = JSON.parse(readFileSync(file, "utf8"));
const checks = [
	["A11Y-1", "text contrast >= 4.5:1 (3:1 large)", (s) => s.contrastFails.length === 0, (s) => s.contrastFails.map((f) => `"${f.text}" ${f.ratio}:1`)],
	["A11Y-2", "icon-only buttons have an accessible name", (s) => s.iconButtonsWithoutLabel === 0, (s) => [`${s.iconButtonsWithoutLabel} unlabeled`]],
	["A11Y-3", "touch targets >= 24px on mobile", (s) => s.viewport !== "mobile" || s.smallTargets.length === 0, (s) => s.smallTargets.map((t) => `${t.el} "${t.label}" ${t.w}x${t.h}`)],
	["A11Y-5", "images have alt", (s) => s.imagesWithoutAlt === 0, (s) => [`${s.imagesWithoutAlt} without alt`]],
	["A11Y-6", "exactly one h1", (s) => s.h1Count === 1, (s) => [`h1 count ${s.h1Count}`]],
	["LAY-1", "no horizontal overflow", (s) => !s.horizontalOverflow, () => ["page scrolls horizontally"]],
	["MOT-2r", "rendered transitions <= 250ms", (s) => s.slowTransitions.length === 0, (s) => s.slowTransitions.map((t) => `${t.el} ${t.ms}ms`)],
	["TOK-4", `<= ${maxFonts} font families rendered`, (s) => Object.keys(s.fontFamilies).length <= maxFonts, (s) => [Object.keys(s.fontFamilies).join(", ")]],
	["TOK-5", "no font weight above 600", (s) => allowHeavy || s.heavyWeights === 0, (s) => [`${s.heavyWeights} text nodes`]],
	["VIS-1r", "no rendered gradient text", (s) => s.gradientText === 0, (s) => [`${s.gradientText} elements`]],
	["VIS-2r", "no rendered CSS gradients", (s) => s.gradients === 0, (s) => [`${s.gradients} elements`]],
	["VIS-7", "no emoji in UI text", (s) => s.emojiText === 0, (s) => [`${s.emojiText} text nodes`]],
	["TYP-1r", "numbers in table cells use tabular-nums", (s) => s.nonTabularNumbers.length === 0, (s) => s.nonTabularNumbers],
	["TYP-2r", "no lorem ipsum rendered", (s) => s.lorem === 0, (s) => [`${s.lorem} text nodes`]],
	["RUN-1", "no console errors", (s) => s.consoleErrors.length === 0, (s) => s.consoleErrors],
	["RUN-0", "page loads with 2xx", (s) => s.status >= 200 && s.status < 300, (s) => [`status ${s.status}`]],
];
let fails = 0;
for (const [id, desc, ok, detail] of checks) {
	const bad = shots.filter((s) => !ok(s));
	if (bad.length) {
		fails++;
		console.log(`${id} FAIL ${desc}`);
		for (const s of bad) console.log(`    ${s.name}: ${detail(s).slice(0, 5).join(" | ")}`);
	} else console.log(`${id} PASS ${desc}`);
}
const radii = {};
for (const s of shots) for (const [r, n] of Object.entries(s.radii)) radii[r] = (radii[r] ?? 0) + n;
const ta = {};
for (const s of shots) for (const [k, n] of Object.entries(s.transitionAllEls ?? {})) ta[k] = Math.max(ta[k] ?? 0, n);
if (Object.keys(ta).length) console.log(`info transition: all rendered (library primitives are exempt; owned code is MOT-1 in grep-checks): ${Object.entries(ta).map(([k, n]) => `${k}(${n})`).join(" ")}`);
console.log(`info radii in use: ${Object.entries(radii).sort((a, b) => b[1] - a[1]).map(([r, n]) => `${r}(${n})`).join(" ")}`);
process.exit(fails);
