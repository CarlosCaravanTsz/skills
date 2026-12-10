#!/usr/bin/env node
// Automated QA of a rendered promo against beats.json and rules.json.
// Writes <out>/report.json, report.md, sheet.jpg (24-frame contact sheet), frames/ (2 fps), transitions/*.jpg (1 s at 10 fps around every beat boundary),
// and <out>/rubric.md (manual items, created once from references/qa-rubric.md).
// Usage: node qa-render.mjs <render.mp4> --beats beats.json --out qa [--src <composition dir>] [--license <audio/LICENSE.md>] [--final]
// --license defaults to audio/LICENSE.md next to the composition dir (--src) or next to beats.json.
// Exit 0 only when every automated critical check passes; with --final also every critical item in <out>/rubric.md is [x] or [n/a: reason].
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { args, contactSheet, extractFrames, freezes, licenceRecord, limitsRaised, loudness, norm, ocrFrames, placeholderBed, probe, rules, sceneCuts, strip } from "./lib.mjs";

const { pos, opt } = args({});
const video = pos[0];
if (!video || !opt.beats) { console.error("usage: qa-render.mjs <render.mp4> --beats beats.json --out qa [--src dir] [--license file] [--final]"); process.exit(2); }
const out = opt.out ?? "qa";
const B = JSON.parse(readFileSync(opt.beats, "utf8"));
const R = rules(B.limits ?? {});
mkdirSync(path.join(out, "transitions"), { recursive: true });
const checks = [];
const add = (id, critical, pass, detail) => checks.push({ id, critical, result: pass === null ? "N/A" : pass ? "PASS" : "FAIL", detail });

// Format
const m = probe(video);
add("FMT-1", true, m.width === B.size[0] && m.height === B.size[1], m.width + "x" + m.height + " (expected " + B.size.join("x") + ")");
add("FMT-2", true, Math.abs(m.duration - B.duration) <= 0.15, m.duration.toFixed(2) + " s (expected " + B.duration + " s)");
add("FMT-3", false, Math.abs(m.fps - B.fps) < 0.5, m.fps + " fps (expected " + B.fps + ")");

// Frames, contact sheet, transition strips
const frames = extractFrames(video, path.join(out, "frames"), 2);
contactSheet(video, path.join(out, "sheet.jpg"), m.duration);
for (const b of B.beats.slice(0, -1)) if (b.end < m.duration) strip(video, path.join(out, "transitions", b.id + "-to-next.jpg"), b.end - 0.5);

// Text: OCR legible words per frame, size, safe area, banned strings, beat copy on screen
const ocr = await ocrFrames(frames, { minHeightPct: R.text.legibleMinHeightPct });
const worst = ocr.reduce((a, f) => (f.words.length > a.words.length ? f : a), { words: [] });
add("TXT-1", true, worst.words.length <= R.text.wordsPerFrameMax, "max " + worst.words.length + " legible words in a frame at " + (worst.t ?? 0) + " s (limit " + R.text.wordsPerFrameMax + "): " + worst.words.map((w) => w.text).join(" ").slice(0, 120));
const beatAt = (t) => B.beats.find((b) => t >= b.start && t < b.end);
const smallHeads = B.beats.filter((b) => b.text).filter((b) => {
	const fs = ocr.filter((f) => f.t >= b.start && f.t < b.end);
	return !fs.some((f) => f.words.some((w) => w.h >= R.text.headlineMinHeightPct));
}).map((b) => b.id);
add("TXT-2", false, smallHeads.length === 0, smallHeads.length ? "no text >= " + R.text.headlineMinHeightPct + "% of height in " + smallHeads.join(", ") : "every beat with a headline shows text >= " + R.text.headlineMinHeightPct + "% of height");
const holds = B.beats.filter((b) => b.text).map((b) => {
	const want = [b.text, b.subtext].join(" ").split(/\s+/).map(norm).filter((w) => w.length >= 3);
	const seen = ocr.filter((f) => f.t >= b.start - 0.25 && f.t < b.end + 0.25).filter((f) => { const have = new Set(f.all.map((w) => norm(w.text))); return want.filter((w) => have.has(w)).length >= Math.ceil(want.length * 0.6); }).length / 2;
	const need = Math.max(0, (want.length * R.text.secondsPerWord + R.text.readPadSeconds) - 0.5);
	return { id: b.id, seen, need, ok: want.length === 0 || seen >= need };
});
const shortHolds = holds.filter((h) => !h.ok);
add("TXT-3", false, shortHolds.length === 0, shortHolds.length ? "copy readable too briefly (or OCR missed it; confirm in frames): " + shortHolds.map((h) => h.id + " " + h.seen + "s<" + h.need.toFixed(1) + "s").join(", ") : "each beat's copy readable for its minimum hold");
const margin = R.safeAreaPct[B.aspect] ?? 5;
const outside = ocr.flatMap((f) => f.words.filter((w) => w.box[0] < margin || w.box[1] < margin || w.box[2] > 100 - margin || w.box[3] > 100 - margin).map((w) => f.t + "s '" + w.text + "'"));
add("SAFE-1", false, outside.length === 0, outside.length ? outside.length + " legible words outside the " + margin + "% safe area: " + outside.slice(0, 6).join(", ") : "all legible words inside the " + margin + "% safe area");

const bannedHits = [];
const scan = (where, text) => {
	for (const re of R.banned) { const mm = text.match(new RegExp(re, "i")); if (mm) bannedHits.push(where + ": '" + mm[0] + "'"); }
	for (const e of text.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? []) if (!R.allowedEmailDomains.some((d) => e.toLowerCase().endsWith("@" + d))) bannedHits.push(where + ": email " + e);
};
for (const f of ocr) scan(f.t + "s (OCR)", f.all.map((w) => w.text).join(" "));

// Source checks
if (opt.src) {
	const files = [];
	const walk = (d) => { for (const n of readdirSync(d)) { if (["node_modules", ".git", ".hyperframes", "renders", "qa"].includes(n) || n.startsWith(".")) continue; const p = path.join(d, n); if (statSync(p).isDirectory()) walk(p); else if (/\.(html|css|tsx?|jsx?|mjs)$/.test(n)) files.push(p); } };
	walk(opt.src);
	const linear = [];
	const literals = [];
	const fams = new Set();
	for (const f of files) {
		const src = readFileSync(f, "utf8");
		const visible = src.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ");
		if (/\.html$/.test(f)) scan(path.relative(opt.src, f), visible);
		for (const css of src.match(/<style[\s\S]*?<\/style>/gi) ?? []) for (const hex of css.replace(/:root\s*\{[^}]*\}/g, "").match(/#[0-9a-fA-F]{3,8}\b/g) ?? []) literals.push(path.relative(opt.src, f) + " " + hex);
		for (const blk of src.match(/\{[^{}]*\}/g) ?? []) if (/\b(scale|x|y|z|xPercent|yPercent|rotationX|rotationY)\s*:/.test(blk) && /ease\s*:\s*["'](none|linear)["']|Easing\.linear/.test(blk)) linear.push(path.relative(opt.src, f) + ": " + blk.replace(/\s+/g, " ").slice(0, 80));
		for (const mm of src.matchAll(/(?:font-family|--font-[\w-]+)\s*:\s*([^;}]+)/gi)) { const first = mm[1].split(",")[0].trim().replace(/['"]/g, "").replace(/^&quot;|&quot;$/g, ""); if (first && !/^var\(|^(inherit|initial|sans-serif|serif|monospace|system-ui|ui-sans-serif|ui-monospace)$/i.test(first)) fams.add(first); }
	}
	add("MOT-1", true, linear.length === 0, linear.length ? "linear ease on a transform tween: " + linear.slice(0, 3).join(" | ") : "no linear transform tweens in " + files.length + " files");
	add("TOK-1", false, literals.length === 0, literals.length ? literals.length + " hex literals in scene styles: " + literals.slice(0, 5).join(", ") : "scene styles use token variables");
	add("TYPE-1", true, fams.size >= 1 && fams.size <= 2, fams.size + " font families: " + [...fams].join(", "));
} else {
	add("MOT-1", true, null, "pass --src to scan the composition");
	add("TYPE-1", true, null, "pass --src to scan the composition");
}
add("DATA-1", true, bannedHits.length === 0, bannedHits.length ? bannedHits.slice(0, 8).join("; ") : "no test data, error states, raw ids or real emails found");

// Cuts: every hard cut must sit on a planned beat boundary
const cuts = sceneCuts(video, R.cuts.sceneThreshold).filter((t) => t > 0.1 && t < m.duration - 0.1);
const boundaries = B.beats.slice(0, -1).map((b) => b.end);
const stray = cuts.filter((t) => !boundaries.some((x) => Math.abs(x - t) <= R.cuts.boundaryToleranceSeconds));
add("CUT-1", true, stray.length === 0, cuts.length + " hard cuts" + (cuts.length ? " at " + cuts.join(", ") : "") + (stray.length ? "; unplanned (not on a beat boundary): " + stray.join(", ") : ""));

// Pace: no static hold longer than the dead-shot limit
const dead = freezes(video, R.timing.deadShotMaxSeconds);
add("PACE-1", false, dead.length === 0, dead.length ? "static " + dead.map((d) => d.start.toFixed(1) + "s for " + (d.duration ?? "the rest") + "s").join(", ") : "no static hold > " + R.timing.deadShotMaxSeconds + " s");

// Audio
if (B.audio === "mute") add("AUD-1", true, null, "mute by decision: " + B.audioReason);
else {
	const l = m.hasAudio ? loudness(video) : null;
	add("AUD-1", true, !!l && l.meanDb > R.audio.meanVolumeMinDb, l ? "mean " + l.meanDb + " dB (min " + R.audio.meanVolumeMinDb + ")" : "no audio stream");
	if (l) add("AUD-2", false, l.maxDb <= R.audio.peakMaxDb && l.meanDb >= R.audio.meanVolumeTargetDb[0] && l.meanDb <= R.audio.meanVolumeTargetDb[1], "peak " + l.maxDb + " dB (max " + R.audio.peakMaxDb + "), mean " + l.meanDb + " dB (target " + R.audio.meanVolumeTargetDb.join(" to ") + ")");
}

// Manual rubric gate
const here = path.dirname(fileURLToPath(import.meta.url));
const rubric = path.join(out, "rubric.md");
const rubricSrc = [path.join(here, "qa-rubric.md"), path.join(here, "..", "references", "qa-rubric.md")].find(existsSync);
if (!rubricSrc && !existsSync(rubric)) { console.error("qa-rubric.md not found next to this script: copy <skill>/references/qa-rubric.md into the tools folder"); process.exit(2); }
if (!existsSync(rubric)) copyFileSync(rubricSrc, rubric);
// AUD-4 (final gate): the music is a licensed library track, not the synthesized placeholder, and audio/LICENSE.md records it.
const raised = limitsRaised(B.limits ?? {});
if (raised.length) add("SHEET-4", true, false, "beats.json limits raises a locked ceiling: " + raised.join(", ") + ". Reduce the visible UI instead (crop, zoom, blur, fewer rows)");
const projectDir = opt.src ?? path.dirname(path.resolve(opt.beats));
const licenseFile = opt.license ?? path.join(projectDir, "..", "audio", "LICENSE.md");
if (!opt.final) add("AUD-4", false, null, "checked with --final: licensed library track instead of the placeholder bed, and " + licenseFile);
else if (B.audio === "mute") add("AUD-4", true, null, "mute by decision: " + B.audioReason);
else {
	const lic = licenceRecord(licenseFile);
	const problems = [];
	if (!lic.ok) problems.push("licence record incomplete or missing (" + lic.missing.join(", ") + "): " + licenseFile);
	const musicSrc = B.style?.music || "assets/audio/bed.wav";
	const musicFile = path.isAbsolute(musicSrc) ? musicSrc : path.join(projectDir, musicSrc);
	if (existsSync(musicFile)) { const p = placeholderBed(musicFile, m.duration); if (p.placeholder) problems.push("music source " + musicSrc + " is the synthesized placeholder: " + p.how); }
	else problems.push("music source not found: " + musicFile);
	if (m.hasAudio) { const p = placeholderBed(video, m.duration); if (p.placeholder) problems.push("render audio is the synthesized placeholder: " + p.how); }
	add("AUD-4", true, problems.length === 0, problems.length ? problems.join("; ") : "licensed track: " + lic.fields.library + " / " + lic.fields.track + " / " + lic.fields.licence);
}

const manualOpen = readFileSync(rubric, "utf8").split("\n").filter((l) => /^- \[ \] \*\*[A-Z]+-\d+\*\* \(critical\)/.test(l)).map((l) => l.match(/\*\*([A-Z]+-\d+)\*\*/)[1]);

const critFail = checks.filter((c) => c.critical && c.result === "FAIL");
const pass = critFail.length === 0 && (!opt.final || manualOpen.length === 0);
const report = { video, format: m, pass, final: !!opt.final, checks, manualOpen, cuts, frames: frames.length };
writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, "\t"));
const md = [
	"# QA " + path.basename(video) + ": " + (pass ? "PASS" : "FAIL"),
	"",
	"| ID | Critical | Result | Detail |",
	"| --- | --- | --- | --- |",
	...checks.map((c) => "| " + c.id + " | " + (c.critical ? "yes" : "") + " | " + c.result + " | " + String(c.detail).replace(/\|/g, "/") + " |"),
	"",
	"Look at: " + path.join(out, "sheet.jpg") + ", every file in " + path.join(out, "transitions") + ", frames in " + path.join(out, "frames") + ".",
	"Manual rubric: " + rubric + (manualOpen.length ? " (open critical: " + manualOpen.join(", ") + ")" : " (all critical items closed)"),
].join("\n");
writeFileSync(path.join(out, "report.md"), md + "\n");
console.log(md);
process.exit(pass ? 0 : 1);
