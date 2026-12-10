#!/usr/bin/env node
// Measure the rendered design tokens of public web pages.
// Usage: node measure-site.mjs <outDir> <url> [url...]
// Writes <outDir>/<host>.png (1440x900 first screen), <host>-full.png and <host>.json (digest).
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const [outDir, ...urls] = process.argv.slice(2);
if (!outDir || urls.length === 0) {
	console.error("usage: node measure-site.mjs <outDir> <url> [url...]");
	process.exit(2);
}
await mkdir(outDir, { recursive: true });

const digestInPage = () => {
	const tally = (m, k, w = 1) => { if (k) m.set(k, (m.get(k) || 0) + w); };
	const top = (m, n = 8) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([value, weight]) => ({ value, weight: Math.round(weight) }));
	const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.05 && r.top < innerHeight * 3; };
	const fonts = new Map(), ink = new Map(), fills = new Map(), borders = new Map(), radii = new Map(), shadows = new Map(), transitions = new Map(), gaps = new Map(), paddings = new Map();
	const typeByRole = {};
	const role = (el) => {
		const t = el.tagName.toLowerCase();
		if (/^h[1-3]$/.test(t)) return t;
		if (t === "button" || el.getAttribute("role") === "button" || (t === "a" && /btn|button/i.test(el.className))) return "button";
		if (t === "nav" || el.closest("nav")) return "nav";
		if (t === "input" || t === "textarea") return "input";
		if (t === "p" || t === "li") return "body";
		if (t === "code" || t === "pre") return "mono";
		return null;
	};
	for (const el of document.querySelectorAll("body *")) {
		if (!visible(el)) continue;
		const s = getComputedStyle(el);
		const r = el.getBoundingClientRect();
		const area = Math.min(r.width * r.height, 200000);
		const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
		if (hasText) {
			tally(fonts, s.fontFamily.split(",")[0].replace(/["']/g, "").trim(), s.fontSize ? parseFloat(s.fontSize) * el.textContent.trim().length : 1);
			tally(ink, s.color, el.textContent.trim().length);
			const rl = role(el);
			if (rl) {
				const key = `${s.fontFamily.split(",")[0].replace(/["']/g, "").trim()} | ${s.fontWeight} | ${s.fontSize}/${s.lineHeight} | ${s.letterSpacing}`;
				typeByRole[rl] ??= new Map();
				tally(typeByRole[rl], key, 1);
			}
		}
		if (s.backgroundColor !== "rgba(0, 0, 0, 0)") tally(fills, s.backgroundColor, area);
		if (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== "none") tally(borders, `${s.borderTopWidth} ${s.borderTopColor}`, 1);
		if (parseFloat(s.borderTopLeftRadius) > 0) tally(radii, s.borderTopLeftRadius, 1);
		if (s.boxShadow !== "none") tally(shadows, s.boxShadow, 1);
		if (s.transitionDuration && s.transitionDuration !== "0s") tally(transitions, `${s.transitionProperty.split(",")[0]} ${s.transitionDuration.split(",")[0]} ${s.transitionTimingFunction.split(",")[0]}`, 1);
		if (s.display.includes("flex") || s.display.includes("grid")) { if (s.rowGap !== "normal" && s.rowGap !== "0px") tally(gaps, s.rowGap, 1); }
		if (parseFloat(s.paddingTop) > 0) tally(paddings, `${s.paddingTop} ${s.paddingRight}`, 1);
	}
	const rootVars = {};
	for (const sheet of document.styleSheets) {
		let rules; try { rules = sheet.cssRules; } catch { continue; }
		for (const rule of rules) {
			if (rule.selectorText === ":root" || rule.selectorText === "html") {
				for (const prop of rule.style) if (prop.startsWith("--") && Object.keys(rootVars).length < 400) rootVars[prop] = rule.style.getPropertyValue(prop).trim();
			}
		}
	}
	const bs = getComputedStyle(document.body);
	return {
		title: document.title,
		body: { background: bs.backgroundColor, htmlBackground: getComputedStyle(document.documentElement).backgroundColor, color: bs.color, font: bs.fontFamily },
		fonts: top(fonts, 6), ink: top(ink, 8), fills: top(fills, 10), borders: top(borders, 8), radii: top(radii, 8),
		shadows: top(shadows, 5), transitions: top(transitions, 8), gaps: top(gaps, 8), paddings: top(paddings, 8),
		type: Object.fromEntries(Object.entries(typeByRole).map(([k, m]) => [k, top(m, 4)])),
		rootVarCount: Object.keys(rootVars).length,
		rootVarsSample: Object.fromEntries(Object.entries(rootVars).filter(([k]) => /color|bg|background|font|radius|ease|duration|gray|accent|border/i.test(k)).slice(0, 80)),
	};
};

const browser = await chromium.launch();
for (const url of urls) {
	const host = new URL(url).hostname.replace(/^www\./, "");
	const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
	try {
		await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
		await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
		await page.waitForTimeout(2500);
		await page.screenshot({ path: path.join(outDir, `${host}.png`) });
		await page.screenshot({ path: path.join(outDir, `${host}-full.png`), fullPage: true }).catch(() => {});
		const digest = await page.evaluate(digestInPage);
		digest.url = url;
		digest.measuredAt = new Date().toISOString();
		await writeFile(path.join(outDir, `${host}.json`), JSON.stringify(digest, null, 2));
		console.log(`ok ${url}`);
	} catch (err) {
		console.log(`fail ${url} ${err.message.split("\n")[0]}`);
	}
	await page.close();
}
await browser.close();
