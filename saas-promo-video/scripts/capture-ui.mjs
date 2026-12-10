#!/usr/bin/env node
// Capture a product view with Playwright as a fidelity reference for the rebuilt UI (never as the shot itself).
// Saves <out>/<name>.png (element or page, 2x) and <out>/<name>.styles.json (fonts, colors, radii, sizes of the element and its text nodes).
// Usage: node capture-ui.mjs --url http://localhost:3000/deals --selector "[data-testid=pipeline]" --name pipeline --out ui-capture [--width 1440 --height 900] [--dark]
// Signed-in views: pass --storage auth.json (a Playwright storageState file the user created). Never write credentials into the repo.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { args } from "./lib.mjs";

const { opt } = args({});
if (!opt.url) { console.error("usage: capture-ui.mjs --url <url> [--selector css] [--name view] [--out dir] [--width 1440] [--height 900] [--dark] [--storage state.json]"); process.exit(2); }
const out = opt.out ?? "ui-capture";
const name = opt.name ?? "view";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: Number(opt.width ?? 1440), height: Number(opt.height ?? 900) }, deviceScaleFactor: 2, colorScheme: opt.dark ? "dark" : "light", ...(opt.storage ? { storageState: opt.storage } : {}) });
const page = await ctx.newPage();
await page.goto(opt.url, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
const target = opt.selector ? page.locator(opt.selector).first() : page.locator("body");
await target.screenshot({ path: path.join(out, name + ".png"), animations: "disabled" });
const styles = await target.evaluate((root) => {
	const pick = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); return { tag: el.tagName.toLowerCase(), text: own ? el.textContent.trim().slice(0, 60) : undefined, w: Math.round(r.width), h: Math.round(r.height), font: s.fontFamily.split(",")[0], size: s.fontSize, weight: s.fontWeight, tracking: s.letterSpacing, color: s.color, bg: s.backgroundColor, radius: s.borderRadius, shadow: s.boxShadow === "none" ? undefined : s.boxShadow }; };
	const all = [root, ...root.querySelectorAll("*")].slice(0, 400).map(pick);
	const count = (k) => Object.entries(all.reduce((a, x) => ((a[x[k]] = (a[x[k]] ?? 0) + 1), a), {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
	return { summary: { fonts: count("font"), sizes: count("size"), colors: count("color"), backgrounds: count("bg"), radii: count("radius") }, textNodes: all.filter((x) => x.text) };
});
writeFileSync(path.join(out, name + ".styles.json"), JSON.stringify(styles, null, "\t"));
await browser.close();
console.log("saved " + path.join(out, name + ".png") + " and " + name + ".styles.json; fonts " + styles.summary.fonts.map((f) => f[0]).join(", "));
