#!/usr/bin/env node
// Beat sheet tool. beats.json is the single source for the story, the on-screen copy and the QA targets.
//   node beats.mjs init --ref refs-analysis/a/analysis.json [--ref ...] --duration 20 --aspect 16:9 [--fps 30] [--proofs N] --out beats.json
//     Without --proofs the proof count follows the references' median beat length; pass --proofs with the number of product actions the story shows.
//   node beats.mjs check beats.json      # exit 1 on any FAIL
//   node beats.mjs md beats.json         # markdown beat sheet for the human
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { args, limitsRaised, median, rules } from "./lib.mjs";

const { pos, opt } = args({ many: ["ref"] });
const cmd = pos[0];
const KINDS = ["hook", "proof", "headline", "payoff", "close"];
const TRANSITIONS = ["morph", "light", "scale", "push", "match-cut", "cut", "end"];
const words = (s) => (s ?? "").trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const r2 = (x) => Math.round(x * 100) / 100;

if (cmd === "init") {
	const D = Number(opt.duration);
	const aspect = opt.aspect ?? "16:9";
	const R = rules();
	if (!D || !R.aspects[aspect]) { console.error("init needs --duration <s> and --aspect 16:9|9:16|4:5|1:1"); process.exit(2); }
	const refs = (opt.ref ?? []).map((f) => JSON.parse(readFileSync(f, "utf8")));
	const raw = refs.length ? median(refs.map((r) => r.beats.medianSeconds)) : 2.5;
	const m = clamp(raw, R.timing.proof[0], R.timing.proof[1]);
	let hook = clamp(m, ...R.timing.hook), payoff = clamp(m, ...R.timing.payoff), close = clamp(2.5, ...R.timing.close);
	let rest = D - hook - payoff - close;
	let proofs = Math.max(1, Math.round(rest / m));
	if (opt.proofs) {
		proofs = Number(opt.proofs);
		// Absorb the surplus or deficit in hook, payoff and close, within their ranges.
		for (const k of ["hook", "payoff", "close"]) {
			const per = rest / proofs, cur = { hook, payoff, close }[k];
			const delta = per > R.timing.proof[1] ? Math.min(R.timing[k][1] - cur, rest - proofs * R.timing.proof[1]) : per < R.timing.proof[0] ? -Math.min(cur - R.timing[k][0], proofs * R.timing.proof[0] - rest) : 0;
			if (k === "hook") hook += delta; else if (k === "payoff") payoff += delta; else close += delta;
			rest -= delta;
		}
	} else {
		while (rest / proofs > R.timing.proof[1]) proofs++;
		while (proofs > 1 && rest / proofs < R.timing.proof[0]) proofs--;
	}
	const kinds = ["hook", ...Array(proofs).fill("proof"), "payoff", "close"];
	const lens = [hook, ...Array(proofs).fill(rest / proofs), payoff, close];
	let t = 0;
	const beats = kinds.map((kind, i) => {
		const b = { id: "b" + (i + 1), kind, start: r2(t), end: r2((t += lens[i])), intent: "FILL", visual: "FILL: one hero component", camera: kind === "proof" ? "FILL: push to <component>" : "FILL", text: "FILL", subtext: "", chips: [], transition: i === kinds.length - 1 ? { type: "end", anchor: "" } : { type: "morph", anchor: "FILL: shared element" }, sfx: [] };
		return b;
	});
	beats.at(-1).end = D;
	const limits = {};
	const p90s = refs.map((r) => r.text?.wordsPerFrame?.p90).filter((x) => typeof x === "number");
	if (p90s.length && Math.max(...p90s) < R.text.wordsPerFrameMax) limits["text.wordsPerFrameMax"] = Math.max(6, Math.max(...p90s));
	const silent = refs.length && refs.every((r) => r.audio === "none");
	const sheet = {
		product: "FILL", message: "FILL: one sentence", audience: "FILL", aspect, size: R.aspects[aspect], fps: Number(opt.fps ?? 30), duration: D,
		style: { direction: "FILL", accent: "#FILL", background: "FILL", ink: "FILL", fonts: ["FILL"], music: silent ? "" : "assets/audio/bed.wav" },
		audio: silent ? "FILL: music+sfx | mute" : "music+sfx", audioReason: "",
		cta: "FILL: one line", doNotShow: ["real customer data", "PII", "invented metrics or testimonials"],
		references: refs.map((r, i) => ({ file: r.file, analysis: opt.ref[i], measured: { beats: r.beats.count, medianBeatSeconds: r.beats.medianSeconds, cuts: r.cuts.count, wordsPerFrameP90: r.text?.wordsPerFrame?.p90 ?? null, audio: r.audio === "none" ? "none" : "yes" }, notes: "FILL: what each beat does, camera, transitions" })),
		limits, limitsReason: Object.keys(limits).length ? "tightened from reference analysis" : "",
		beats,
	};
	if (existsSync(opt.out ?? "beats.json") && !opt.force) { console.error((opt.out ?? "beats.json") + " exists; pass --force to overwrite"); process.exit(1); }
	mkdirSync(path.dirname(path.resolve(opt.out ?? "beats.json")), { recursive: true });
	writeFileSync(opt.out ?? "beats.json", JSON.stringify(sheet, null, "\t") + "\n");
	console.log("wrote " + (opt.out ?? "beats.json") + ": " + beats.length + " beats (" + kinds.join(", ") + "), reference median beat " + r2(m) + " s");
	process.exit(0);
}

const file = pos[1];
if (!file || !["check", "md"].includes(cmd)) { console.error("usage: beats.mjs init|check|md ..."); process.exit(2); }
const B = JSON.parse(readFileSync(file, "utf8"));

if (cmd === "md") {
	const cell = (s) => String(s ?? "").replace(/\|/g, "/");
	console.log([
		"Product: " + B.product + " | Message: " + B.message + " | Format: " + B.aspect + " " + B.size?.join("x") + " | Duration: " + B.duration + " s | fps: " + B.fps,
		"Style: " + B.style.direction + " | Accent: " + B.style.accent + " | Background: " + B.style.background + " | Fonts: " + B.style.fonts.join(", ") + " | Audio: " + B.audio + (B.style.music ? " (" + B.style.music + ")" : ""),
		"",
		"| # | t (s) | Intent | Visual (hero component) | Camera / focus | On-screen text | Transition (anchor) | Audio / SFX |",
		"| --- | --- | --- | --- | --- | --- | --- | --- |",
		...B.beats.map((b, i) => "| " + (i + 1) + " | " + b.start + "–" + b.end + " | " + cell(b.kind + ": " + b.intent) + " | " + cell(b.visual) + " | " + cell(b.camera) + " | " + cell([b.text, b.subtext, ...(b.chips ?? [])].filter(Boolean).join(" / ")) + " | " + cell(b.transition.type + (b.transition.anchor ? " (" + b.transition.anchor + ")" : "")) + " | " + cell((b.sfx ?? []).join(", ")) + " |"),
		"",
		"CTA: " + B.cta,
	].join("\n"));
	process.exit(0);
}

const R = rules(B.limits ?? {});
const res = [];
const add = (level, id, msg) => res.push({ level, id, msg });
const fail = (id, msg) => add("FAIL", id, msg);
const warn = (id, msg) => add("WARN", id, msg);

if (JSON.stringify(B).includes("FILL")) fail("SHEET-1", "placeholders left: " + (JSON.stringify(B).match(/"[^"]*FILL[^"]*"/g) ?? []).slice(0, 5).join(", "));
for (const k of ["product", "message", "audience", "cta"]) if (!String(B[k] ?? "").trim()) fail("SHEET-2", "missing " + k);
if (words(B.message).length > 20 || (B.message.match(/[.!?](\s|$)/g) ?? []).length > 1) fail("MSG-1", "message is not one short sentence: " + B.message);
if (!R.aspects[B.aspect]) fail("FMT-1", "aspect must be one of " + Object.keys(R.aspects).join(", "));
else if (JSON.stringify(B.size) !== JSON.stringify(R.aspects[B.aspect])) fail("FMT-1", "size " + B.size + " does not match " + B.aspect + " " + R.aspects[B.aspect]);
if (![24, 25, 30, 50, 60].includes(B.fps)) fail("FMT-2", "fps " + B.fps);
if (!/^#[0-9a-fA-F]{6}$/.test(B.style?.accent ?? "")) fail("STYLE-1", "style.accent must be exactly one hex color");
if (!Array.isArray(B.style?.fonts) || B.style.fonts.length < 1 || B.style.fonts.length > 2) fail("STYLE-2", "style.fonts must list 1 or 2 families");
if (B.audio === "mute") { if (!String(B.audioReason ?? "").trim()) fail("AUD-0", "audio is mute: write audioReason"); }
else if (B.audio !== "music+sfx") fail("AUD-0", "audio must be music+sfx or mute");
else if (!B.style.music) fail("AUD-0", "style.music path missing");
if (!Array.isArray(B.doNotShow) || !B.doNotShow.length) fail("SHEET-3", "doNotShow is empty");
if (Object.keys(B.limits ?? {}).length && !String(B.limitsReason ?? "").trim()) fail("SHEET-4", "limits override without limitsReason");
for (const x of limitsRaised(B.limits ?? {})) fail("SHEET-4", "limits raises a locked ceiling: " + x + ". Reduce the visible UI instead (crop, zoom, blur, fewer rows)");

const beats = B.beats ?? [];
if (beats.length < 3) fail("BEAT-1", "need at least hook, one proof and close");
if (beats[0]?.kind !== "hook") fail("BEAT-2", "first beat must be hook");
if (beats.at(-1)?.kind !== "close") fail("BEAT-2", "last beat must be close");
if (!beats.some((b) => b.kind === "proof")) fail("BEAT-2", "no proof beat");
if (Math.abs((beats[0]?.start ?? 1)) > 0.01) fail("BEAT-3", "first beat must start at 0");
if (Math.abs((beats.at(-1)?.end ?? 0) - B.duration) > 0.01) fail("BEAT-3", "last beat must end at duration " + B.duration);
let overlayWords = 0;
beats.forEach((b, i) => {
	const tag = b.id + " (" + b.kind + ")";
	if (!KINDS.includes(b.kind)) fail("BEAT-4", tag + ": kind must be " + KINDS.join("|"));
	if (i > 0 && Math.abs(b.start - beats[i - 1].end) > 0.01) fail("BEAT-3", tag + ": starts at " + b.start + ", previous ends at " + beats[i - 1].end);
	const len = r2(b.end - b.start);
	const range = R.timing[b.kind];
	if (range && (len < range[0] - 0.01 || len > range[1] + 0.01)) fail("TIME-1", tag + ": " + len + " s outside " + range[0] + "–" + range[1] + " s");
	const hw = words(b.text).length, sw = words(b.subtext).length, chips = b.chips ?? [];
	if (hw > R.text.headlineWordsHardMax) fail("TXT-1", tag + ": headline " + hw + " words > " + R.text.headlineWordsHardMax);
	else if (hw > R.text.headlineWordsMax) warn("TXT-1", tag + ": headline " + hw + " words > " + R.text.headlineWordsMax + " (allowed up to " + R.text.headlineWordsHardMax + ")");
	if (sw > R.text.subtextWordsMax) fail("TXT-2", tag + ": subtext " + sw + " words > " + R.text.subtextWordsMax);
	if (sw && !hw) fail("TXT-2", tag + ": subtext without a headline");
	if ((b.subtext ?? "").includes("\n") || ((b.subtext ?? "").match(/[.!?](\s|$)/g) ?? []).length > 1) fail("TXT-2", tag + ": subtext must be one line, one sentence");
	if (chips.length > R.text.chipsMax || chips.some((c) => words(c).length > R.text.chipWordsMax)) fail("TXT-3", tag + ": max " + R.text.chipsMax + " chips of " + R.text.chipWordsMax + " words");
	const bw = hw + sw + chips.reduce((n, c) => n + words(c).length, 0);
	overlayWords += bw;
	if (bw > R.text.wordsPerFrameMax) fail("TXT-4", tag + ": " + bw + " overlay words > " + R.text.wordsPerFrameMax + " per frame");
	const need = r2((hw + sw) * R.text.secondsPerWord + R.text.readPadSeconds);
	if (hw && len < need) fail("TXT-5", tag + ": " + len + " s on screen < " + need + " s to read " + (hw + sw) + " words");
	if (!String(b.visual ?? "").trim()) fail("BEAT-5", tag + ": visual missing");
	if (b.kind === "proof" && !String(b.camera ?? "").trim()) fail("BEAT-5", tag + ": proof beat needs a camera move or focus");
	if (b.kind === "proof" && !String(b.intent ?? "").match(/→|->|then|so|result/i)) warn("BEAT-6", tag + ": proof intent should name action -> result");
	const last = i === beats.length - 1;
	if (!TRANSITIONS.includes(b.transition?.type)) fail("CUT-0", tag + ": transition.type must be " + TRANSITIONS.join("|"));
	if (last && b.transition?.type !== "end") fail("CUT-0", tag + ": last beat transition must be end");
	if (!last && String(b.transition?.anchor ?? "").trim().length < 3) fail("CUT-0", tag + ": transition needs an anchor (shared element, color or motion)");
	for (const re of R.banned) for (const s of [b.text, b.subtext, ...chips]) if (s && new RegExp(re, "i").test(s)) fail("DATA-1", tag + ": banned text /" + re + "/ in '" + s + "'");
});
const close = beats.at(-1);
if (close && !words(B.cta).length) fail("CLOSE-1", "close needs the one-line cta");
if (words(B.cta).length > 8) warn("CLOSE-1", "cta longer than 8 words");
const budget = Math.round((R.text.wordsPer10s * B.duration) / 10);
if (overlayWords > budget) fail("TXT-6", overlayWords + " overlay words > " + budget + " for " + B.duration + " s");

const fails = res.filter((r) => r.level === "FAIL");
for (const r of res) console.log(r.level + " " + r.id + " " + r.msg);
console.log((fails.length ? "FAIL" : "PASS") + " beats " + file + ": " + beats.length + " beats, " + overlayWords + "/" + budget + " overlay words, " + fails.length + " fail, " + (res.length - fails.length) + " warn");
process.exit(fails.length ? 1 : 0);
