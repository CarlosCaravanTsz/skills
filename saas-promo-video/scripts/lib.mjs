// Shared helpers for analyze-reference.mjs, beats.mjs and qa-render.mjs. Needs ffmpeg + ffprobe on PATH.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const rulesFile = JSON.parse(readFileSync(path.join(here, "rules.json"), "utf8"));

// Flatten {value} entries; overrides is beats.json "limits" ({ "text.wordsPerFrameMax": 10 }).
// text.wordsPerFrameMax is a critical ceiling of 12: an override may tighten it, never raise it (see limitsRaised).
export function rules(overrides = {}) {
	const out = structuredClone(rulesFile);
	const flat = (o) => { for (const k of Object.keys(o)) if (o[k] && typeof o[k] === "object" && "value" in o[k]) o[k] = o[k].value; else if (o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) flat(o[k]); };
	flat(out);
	for (const [key, v] of Object.entries(overrides)) {
		const parts = key.split(".");
		let o = out;
		for (const p of parts.slice(0, -1)) o = o[p];
		if (!(parts.at(-1) in o)) throw new Error("unknown limit " + key);
		o[parts.at(-1)] = v;
	}
	if (out.text.wordsPerFrameMax > LOCKED_WORDS_PER_FRAME) out.text.wordsPerFrameMax = LOCKED_WORDS_PER_FRAME;
	return out;
}

export const LOCKED_WORDS_PER_FRAME = rulesFile.text.wordsPerFrameMax.value;
// Keys in beats.json "limits" that raise a locked ceiling, as ["text.wordsPerFrameMax=20"].
export function limitsRaised(overrides = {}) {
	const v = overrides["text.wordsPerFrameMax"];
	return typeof v === "number" && v > LOCKED_WORDS_PER_FRAME ? ["text.wordsPerFrameMax=" + v + " > " + LOCKED_WORDS_PER_FRAME] : [];
}

export function args(spec) {
	const argv = process.argv.slice(2);
	const pos = [];
	const opt = {};
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (!a.startsWith("--")) { pos.push(a); continue; }
		const k = a.slice(2);
		const next = argv[i + 1];
		const val = next === undefined || next.startsWith("--") ? true : (i++, next);
		if (spec.many?.includes(k)) (opt[k] ??= []).push(val); else opt[k] = val;
	}
	return { pos, opt };
}

export function run(cmd, argv, { allowFail = false } = {}) {
	const r = spawnSync(cmd, argv, { encoding: "utf8", maxBuffer: 1 << 28 });
	if (r.error) throw new Error(cmd + ": " + r.error.message);
	if (r.status !== 0 && !allowFail) throw new Error(cmd + " " + argv.join(" ") + "\n" + (r.stderr || "").slice(-2000));
	return r;
}

export function probe(file) {
	const j = JSON.parse(run("ffprobe", ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", file]).stdout);
	const v = j.streams.find((s) => s.codec_type === "video");
	if (!v) throw new Error("no video stream in " + file);
	const [n, d] = v.avg_frame_rate.split("/").map(Number);
	return { duration: Number(j.format.duration), width: v.width, height: v.height, fps: d ? Math.round((n / d) * 100) / 100 : n, hasAudio: j.streams.some((s) => s.codec_type === "audio") };
}

// Hard cuts: frames whose scene-change score exceeds threshold. Approximate; morphs and light changes can score high too.
export function sceneCuts(file, threshold) {
	const r = run("ffmpeg", ["-hide_banner", "-i", file, "-an", "-vf", "scale=480:-2,select='gt(scene," + threshold + ")',showinfo", "-f", "null", "-"], { allowFail: true });
	return [...r.stderr.matchAll(/pts_time:([\d.]+)/g)].map((m) => Math.round(Number(m[1]) * 100) / 100);
}

// Static holds: spans where the picture does not change for at least minSeconds.
export function freezes(file, minSeconds) {
	const r = run("ffmpeg", ["-hide_banner", "-i", file, "-an", "-vf", "scale=480:-2,freezedetect=n=0.001:d=" + minSeconds, "-f", "null", "-"], { allowFail: true });
	const starts = [...r.stderr.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => Number(m[1]));
	const durs = [...r.stderr.matchAll(/freeze_duration: ([\d.]+)/g)].map((m) => Number(m[1]));
	return starts.map((s, i) => ({ start: s, duration: durs[i] ?? null }));
}

export function loudness(file) {
	const r = run("ffmpeg", ["-hide_banner", "-i", file, "-vn", "-af", "volumedetect", "-f", "null", "-"], { allowFail: true });
	const mean = r.stderr.match(/mean_volume: (-?[\d.]+|-inf) dB/);
	const max = r.stderr.match(/max_volume: (-?[\d.]+|-inf) dB/);
	const num = (m) => (m ? (m[1] === "-inf" ? -Infinity : Number(m[1])) : null);
	return { meanDb: num(mean), maxDb: num(max) };
}

export function extractFrames(file, dir, fps) {
	mkdirSync(dir, { recursive: true });
	run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", file, "-vf", "fps=" + fps + ",scale=960:-2", "-q:v", "3", path.join(dir, "f_%04d.jpg")]);
	return readdirSync(dir).filter((f) => /^f_\d+\.jpg$/.test(f)).sort().map((f, i) => ({ file: path.join(dir, f), t: Math.round((i / fps) * 100) / 100 }));
}

export function contactSheet(file, out, duration, { cols = 4, rows = 6 } = {}) {
	const n = cols * rows;
	run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", file, "-vf", "fps=" + n + "/" + duration.toFixed(3) + ",scale=-2:270,tile=" + cols + "x" + rows + ":padding=6:color=0x222222", "-frames:v", "1", "-q:v", "3", out]);
}

export function strip(file, out, start, seconds = 1, fps = 10) {
	run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-ss", Math.max(0, start).toFixed(3), "-t", String(seconds), "-i", file, "-vf", "fps=" + fps + ",scale=-2:216,tile=5x" + Math.ceil((seconds * fps) / 5) + ":padding=4", "-frames:v", "1", "-q:v", "3", out]);
}

export function spectrogram(file, out) {
	run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", file, "-lavfi", "showspectrumpic=s=1200x400:legend=0", out], { allowFail: true });
}

// OCR every frame; keep legible words (confidence, size). Returns [{t, words:[{text, h, box}]}] with h and box in % of frame.
export async function ocrFrames(frames, { minConf = 70, minHeightPct }) {
	let createWorker;
	try { ({ createWorker } = await import("tesseract.js")); } catch { throw new Error("tesseract.js missing: run npm install in the tools folder (see SKILL.md requirements)"); }
	const w = await createWorker("eng", 1, { cachePath: here });
	const out = [];
	for (const f of frames) {
		const { data } = await w.recognize(f.file, {}, { blocks: true });
		const W = data.imageWidth ?? 960;
		const H = data.imageHeight ?? 540;
		const words = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)))
			.filter((x) => x.confidence >= minConf && /[A-Za-z0-9]/.test(x.text) && x.text.replace(/[^A-Za-z0-9]/g, "").length >= 2)
			.map((x) => ({ text: x.text, h: ((x.bbox.y1 - x.bbox.y0) / H) * 100, box: [(x.bbox.x0 / W) * 100, (x.bbox.y0 / H) * 100, (x.bbox.x1 / W) * 100, (x.bbox.y1 / H) * 100] }));
		out.push({ t: f.t, all: words, words: words.filter((x) => x.h >= minHeightPct) });
	}
	await w.terminate();
	return out;
}

export const norm = (s) => s.toLowerCase().replace(/[^a-z0-9áéíóúñü%$.,]/g, "").replace(/[.,]$/, "");

// Group consecutive frames with similar legible text into on-screen text events.
export function textEvents(ocr, fps) {
	const events = [];
	let cur = null;
	const jac = (a, b) => { const A = new Set(a), B = new Set(b); const i = [...A].filter((x) => B.has(x)).length; return i / (new Set([...A, ...B]).size || 1); };
	for (const f of ocr) {
		const ws = f.words.map((w) => norm(w.text)).filter(Boolean);
		if (!ws.length) { if (cur) events.push(cur); cur = null; continue; }
		if (cur && jac(cur.last, ws) >= 0.5) { cur.end = f.t + 1 / fps; cur.last = ws; if (ws.length > cur.words.length) cur.words = ws; continue; }
		if (cur) events.push(cur);
		cur = { start: f.t, end: f.t + 1 / fps, words: ws, last: ws };
	}
	if (cur) events.push(cur);
	return events.map(({ last, ...e }) => ({ ...e, start: +e.start.toFixed(2), end: +e.end.toFixed(2), seconds: +(e.end - e.start).toFixed(2), count: e.words.length, text: e.words.join(" ") }));
}

export const pct = (arr, p) => { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]; };
export const median = (arr) => pct(arr, 50);

// Placeholder bed detection. make-audio.sh tags bed.wav with comment=saas-promo-video:placeholder-bed; a re-encode or
// transcode drops the tag, so also correlate the audio waveform with a bed regenerated for the same length.
export const PLACEHOLDER_TAG = "saas-promo-video:placeholder-bed";
const PLACEHOLDER_CORR_MIN = 0.9;

function comment(file) {
	const r = run("ffprobe", ["-v", "error", "-show_entries", "format_tags=comment", "-of", "csv=p=0", file], { allowFail: true });
	return r.stdout.trim();
}

function pcm(file, seconds) {
	const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", file, "-vn", "-t", String(seconds), "-af", "aresample=8000:async=1:first_pts=0", "-ac", "1", "-ar", "8000", "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
	if (r.status !== 0) return new Float64Array(0);
	const buf = r.stdout;
	const n = Math.floor(buf.length / 4);
	const out = new Float64Array(n);
	for (let i = 0; i < n; i++) out[i] = buf.readFloatLE(i * 4);
	return out;
}

// Max normalized cross-correlation over lags of +-50 ms (AAC encoder delay, small offsets).
function waveCorr(a, b, maxLag = 400) {
	let best = 0;
	for (let lag = -maxLag; lag <= maxLag; lag++) {
		const ia = Math.max(0, lag), ib = Math.max(0, -lag);
		const n = Math.min(a.length - ia, b.length - ib);
		if (n < 8000) continue;
		let sa = 0, sb = 0;
		for (let i = 0; i < n; i++) { sa += a[ia + i]; sb += b[ib + i]; }
		const ma = sa / n, mb = sb / n;
		let num = 0, da = 0, db = 0;
		for (let i = 0; i < n; i++) { const x = a[ia + i] - ma, y = b[ib + i] - mb; num += x * y; da += x * x; db += y * y; }
		if (da > 0 && db > 0) best = Math.max(best, num / Math.sqrt(da * db));
	}
	return best;
}

// Returns { placeholder, how } for one audio file (a music source file or a render).
export function placeholderBed(file, seconds) {
	if (comment(file).includes(PLACEHOLDER_TAG)) return { placeholder: true, how: "placeholder tag in " + path.basename(file) };
	const script = path.join(here, "make-audio.sh");
	const dir = path.join(tmpdir(), "promo-placeholder-" + process.pid + "-" + Math.random().toString(36).slice(2));
	mkdirSync(dir, { recursive: true });
	try {
		run("bash", [script, dir, String(Math.ceil(seconds))]);
		const c = waveCorr(pcm(file, seconds), pcm(path.join(dir, "bed.wav"), seconds));
		return { placeholder: c >= PLACEHOLDER_CORR_MIN, how: "waveform correlation with the synthesized bed " + c.toFixed(2) + " (placeholder at >= " + PLACEHOLDER_CORR_MIN + ")" };
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

// Music licence record (audio/LICENSE.md next to the HyperFrames project). Required fields: Library, Track, Licence.
export function licenceRecord(file) {
	if (!file || !existsSync(file)) return { ok: false, missing: ["file " + (file ?? "audio/LICENSE.md")] };
	const text = readFileSync(file, "utf8");
	const field = (name) => {
		const m = text.match(new RegExp("^\\s*[-*]?\\s*\\**" + name + "\\**\\s*:\\s*(.*)$", "im"));
		return m ? m[1].replace(/\*+/g, "").trim() : "";
	};
	const fields = { library: field("Library"), track: field("Track"), licence: field("Licence(?: type)?(?: or proof)?"), trackFile: field("Track file"), commitTrack: field("Commit track") };
	const bad = (v) => !v || /\bFILL\b|<[^>]*>/.test(v);
	const missing = ["library", "track", "licence"].filter((k) => bad(fields[k]));
	return { ok: missing.length === 0, missing, fields };
}
