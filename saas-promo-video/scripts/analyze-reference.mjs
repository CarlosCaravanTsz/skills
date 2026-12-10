#!/usr/bin/env node
// Measure a reference video: format, hard cuts, shot lengths, static holds, on-screen text timing (OCR), audio.
// Writes <out>/analysis.json, analysis.md, sheet.jpg (24 frames), key/shot_NN.jpg (one per shot), spectrogram.png, frames/.
// Usage: node analyze-reference.mjs <video.mp4> --out refs-analysis/<name> [--fps 2] [--no-ocr]
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { args, contactSheet, extractFrames, freezes, loudness, median, ocrFrames, pct, probe, rules, run, sceneCuts, spectrogram, textEvents } from "./lib.mjs";

const { pos, opt } = args({});
const file = pos[0];
if (!file) { console.error("usage: analyze-reference.mjs <video> --out <dir> [--fps 2] [--no-ocr]"); process.exit(2); }
const out = opt.out ?? path.join("refs-analysis", path.basename(file).replace(/\.[^.]+$/, ""));
const fps = Number(opt.fps ?? 2);
const R = rules();
mkdirSync(path.join(out, "key"), { recursive: true });

const meta = probe(file);
const cuts = sceneCuts(file, R.cuts.sceneThreshold).filter((t) => t > 0.2 && t < meta.duration - 0.2);
const bounds = [0, ...cuts, meta.duration];
const shots = bounds.slice(1).map((end, i) => ({ start: bounds[i], end, seconds: +(end - bounds[i]).toFixed(2) }));
shots.forEach((s, i) => {
	const mid = (s.start + s.end) / 2;
	run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-ss", mid.toFixed(3), "-i", file, "-frames:v", "1", "-vf", "scale=960:-2", "-q:v", "3", path.join(out, "key", "shot_" + String(i + 1).padStart(2, "0") + ".jpg")]);
});
contactSheet(file, path.join(out, "sheet.jpg"), meta.duration);
const holds = freezes(file, 1.5);
const audio = meta.hasAudio ? loudness(file) : null;
if (meta.hasAudio) spectrogram(file, path.join(out, "spectrogram.png"));

let text = null;
if (!opt["no-ocr"]) {
	const frames = extractFrames(file, path.join(out, "frames"), fps);
	const ocr = await ocrFrames(frames, { minHeightPct: R.text.legibleMinHeightPct });
	const perFrame = ocr.map((f) => f.words.length);
	const events = textEvents(ocr, fps);
	const big = ocr.map((f) => Math.max(0, ...f.words.map((w) => w.h)));
	text = {
		wordsPerFrame: { median: median(perFrame), p90: pct(perFrame, 90), max: Math.max(0, ...perFrame) },
		largestTextHeightPct: { median: +median(big.filter(Boolean)).toFixed(1), max: +Math.max(0, ...big).toFixed(1) },
		events,
		secondsPerWord: +median(events.filter((e) => e.count <= 8).map((e) => e.seconds / e.count)).toFixed(2),
		framesWithText: perFrame.filter(Boolean).length + "/" + perFrame.length,
	};
}

// Beat boundaries: hard cuts plus starts of new text events, merged when closer than 1 s.
const marks = [...cuts, ...(text?.events ?? []).map((e) => e.start)].filter((t) => t > 0.5 && t < meta.duration - 0.5).sort((a, b) => a - b);
const beatsAt = [];
for (const t of marks) if (!beatsAt.length || t - beatsAt.at(-1) >= 1) beatsAt.push(+t.toFixed(2));
const beatBounds = [0, ...beatsAt, meta.duration];
const beatSeconds = beatBounds.slice(1).map((e, i) => +(e - beatBounds[i]).toFixed(2));

const analysis = {
	file: path.basename(file),
	format: { ...meta, aspect: (meta.width / meta.height).toFixed(3) },
	cuts: { count: cuts.length, perTenSeconds: +((cuts.length / meta.duration) * 10).toFixed(2), at: cuts },
	shots: { count: shots.length, medianSeconds: median(shots.map((s) => s.seconds)), list: shots },
	beats: { count: beatSeconds.length, medianSeconds: median(beatSeconds), at: beatBounds.map((t) => +t.toFixed(2)), seconds: beatSeconds },
	staticHolds: holds,
	audio: meta.hasAudio ? { ...audio } : "none",
	text,
};
writeFileSync(path.join(out, "analysis.json"), JSON.stringify(analysis, null, "\t"));

const md = [
	"# Reference analysis: " + analysis.file,
	"",
	"| Metric | Value |",
	"| --- | --- |",
	"| Format | " + meta.width + "x" + meta.height + ", " + meta.fps + " fps, " + meta.duration.toFixed(1) + " s |",
	"| Hard cuts | " + cuts.length + " (" + analysis.cuts.perTenSeconds + " per 10 s) at " + (cuts.join(", ") || "none") + " |",
	"| Beats (cuts + text changes) | " + beatSeconds.length + ", median " + analysis.beats.medianSeconds + " s |",
	"| Static holds >= 1.5 s | " + (holds.map((h) => h.start.toFixed(1) + "s+" + (h.duration ?? "end")).join(", ") || "none") + " |",
	"| Audio | " + (meta.hasAudio ? "mean " + audio.meanDb + " dB, peak " + audio.maxDb + " dB" : "none (silent)") + " |",
	...(text ? [
		"| Legible words per frame | median " + text.wordsPerFrame.median + ", p90 " + text.wordsPerFrame.p90 + ", max " + text.wordsPerFrame.max + " |",
		"| Largest text height | median " + text.largestTextHeightPct.median + "% of frame height |",
		"| Seconds on screen per word | " + text.secondsPerWord + " (median, events of <= 8 words) |",
	] : []),
	"",
	"## Beats",
	"",
	"| # | Start | Seconds | Key frame |",
	"| --- | --- | --- | --- |",
	...beatSeconds.map((s, i) => "| " + (i + 1) + " | " + beatBounds[i].toFixed(2) + " | " + s + " | |"),
	"",
	...(text ? ["## On-screen text (OCR, legible words only)", "", "| Start | End | Words | Text |", "| --- | --- | --- | --- |", ...text.events.map((e) => "| " + e.start + " | " + e.end + " | " + e.count + " | " + e.text.slice(0, 80) + " |"), ""] : []),
	"Next: open sheet.jpg and key/*.jpg. For each beat write what it shows, the camera move and the transition into the next beat in beats.json references[].notes.",
].join("\n");
writeFileSync(path.join(out, "analysis.md"), md + "\n");
console.log(md);
