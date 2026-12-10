#!/usr/bin/env node
// Screenshot a running web app and measure rendered UI facts for saas-ui-audit.
// Requires: Node >= 20, playwright@1.65.2 installed next to this file (see SKILL.md).
// Usage:
//   node screenshot.mjs --url http://localhost:3000 --routes /,/settings --out ui-audit \
//        [--themes light,dark] [--theme-key theme] [--wait 1500] [--viewports desktop,mobile]
//        [--full 0] (viewport-sized shot instead of full page) [--click "<playwright selector>"] (click after load, e.g. open a sheet)
// Writes <out>/<route>-<viewport>-<theme>.png and <out>/report.json. Exit 1 if a page fails to load.
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const args = Object.fromEntries(
	process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const base = args.url ?? "http://localhost:3000";
const routes = (args.routes ?? "/").split(",");
const out = args.out ?? "ui-audit";
const themes = (args.themes ?? "light").split(",");
const themeKey = args["theme-key"] ?? "theme";
const wait = Number(args.wait ?? 1500);
const allViewports = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const viewports = Object.fromEntries((args.viewports ?? "desktop,mobile").split(",").map((v) => [v, allViewports[v]]).filter(([, v]) => v));
const fullPage = args.full !== "0";
const click = args.click;

const measure = () => {
	const parse = (c) => {
		const m = c.match(/rgba?\(([^)]+)\)/);
		if (!m) return null;
		const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
		return { r, g, b, a };
	};
	const lum = ({ r, g, b }) => {
		const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
		return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
	};
	const bgOf = (el) => {
		for (let e = el; e; e = e.parentElement) {
			const c = parse(getComputedStyle(e).backgroundColor);
			if (c && c.a > 0.9) return c;
		}
		return parse(getComputedStyle(document.body).backgroundColor) ?? { r: 255, g: 255, b: 255, a: 1 };
	};
	const visible = (el) => {
		const r = el.getBoundingClientRect();
		const s = getComputedStyle(el);
		return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && Number(s.opacity) > 0.1;
	};
	const targets = [];
	const describe = (el) => el.tagName.toLowerCase() + (el.dataset?.slot ? `[data-slot=${el.dataset.slot}]` : typeof el.className === "string" && el.className ? "." + el.className.split(" ")[0] : "");
	const facts = { nonTabularNumbers: [],contrastFails: [], smallTargets: [], slowTransitions: [], transitionAll: 0, gradients: 0, gradientText: 0, fontFamilies: {}, heavyWeights: 0, radii: {}, transitionAllEls: {}, emojiText: 0, lorem: 0 };
	const emoji = /\p{Extended_Pictographic}/u;
	for (const el of document.querySelectorAll("body *")) {
		if (!visible(el)) continue;
		const s = getComputedStyle(el);
		const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
		if (text) {
			const fg = parse(s.color);
			if (fg) {
				const bg = bgOf(el);
				const [L1, L2] = [lum(fg), lum(bg)].sort((a, b) => b - a);
				const ratio = (L1 + 0.05) / (L2 + 0.05);
				const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && Number(s.fontWeight) >= 700);
				const disabled = el.closest("[disabled],[aria-disabled='true'],[data-disabled]");
				if (!disabled && fg.a > 0.5 && ratio < (large ? 3 : 4.5)) facts.contrastFails.push({ text: text.slice(0, 40), ratio: Math.round(ratio * 100) / 100, color: s.color });
			}
			const fam = s.fontFamily.split(",")[0].replace(/["']/g, "").trim();
			facts.fontFamilies[fam] = (facts.fontFamilies[fam] ?? 0) + 1;
			if (Number(s.fontWeight) > 600) facts.heavyWeights++;
			if (emoji.test(text)) facts.emojiText++;
			if (/lorem ipsum/i.test(text)) facts.lorem++;
		}
		if ((s.backgroundClip === "text" || s.webkitBackgroundClip === "text") && s.backgroundImage.includes("gradient")) facts.gradientText++;
		else if (s.backgroundImage.includes("gradient")) facts.gradients++;
		if (s.transitionProperty.split(",").some((p) => p.trim() === "all") && s.transitionDuration !== "0s") { facts.transitionAll++; facts.transitionAllEls[describe(el)] = (facts.transitionAllEls[describe(el)] ?? 0) + 1; }
		for (const d of s.transitionDuration.split(",")) {
			const ms = d.trim().endsWith("ms") ? parseFloat(d) : parseFloat(d) * 1000;
			if (ms > 250) facts.slowTransitions.push({ el: describe(el), ms });
		}
		const r = parseFloat(s.borderTopLeftRadius);
		if (r > 0 && r < 1000) facts.radii[`${r}px`] = (facts.radii[`${r}px`] ?? 0) + 1;
		if (el.matches("a[href],button,[role=button],input:not([type=hidden]),select,textarea,[role=checkbox],[role=switch],[role=tab],[role=menuitem]")) targets.push(el);
		if (text && /\d/.test(text) && /^[\d\s.,:%$€£+\-−()]+$/.test(text) && el.closest("td,th,[role=cell],[role=gridcell]") && !s.fontVariantNumeric.includes("tabular-nums")) facts.nonTabularNumbers.push(text.slice(0, 20));
	}
	// WCAG 2.5.8: a target under 24x24 passes if a 24px circle on its center does not reach another target's center.
	const boxes = targets
		.map((el) => ({ el, b: el.getBoundingClientRect(), s: getComputedStyle(el) }))
		.filter(({ b, s }) => b.width > 2 && b.height > 2 && s.clipPath !== "inset(50%)" && s.clip !== "rect(0px, 0px, 0px, 0px)");
	for (const { el, b } of boxes) {
		if (b.width >= 24 && b.height >= 24) continue;
		const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
		const crowded = boxes.some((o) => o.el !== el && !o.el.contains(el) && !el.contains(o.el) && Math.hypot(o.b.left + o.b.width / 2 - cx, o.b.top + o.b.height / 2 - cy) < 24);
		if (crowded) facts.smallTargets.push({ el: describe(el), label: (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30), w: Math.round(b.width), h: Math.round(b.height) });
	}
	facts.horizontalOverflow = document.documentElement.scrollWidth > window.innerWidth + 1;
	facts.iconButtonsWithoutLabel = [...document.querySelectorAll("button,[role=button]")].filter((b) => visible(b) && !b.textContent.trim() && !b.getAttribute("aria-label") && !b.getAttribute("aria-labelledby") && !b.title).length;
	facts.imagesWithoutAlt = [...document.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt")).length;
	facts.h1Count = document.querySelectorAll("h1").length;
	facts.contrastFails = facts.contrastFails.slice(0, 15);
	facts.smallTargets = facts.smallTargets.slice(0, 15);
	facts.slowTransitions = facts.slowTransitions.slice(0, 15);
	facts.nonTabularNumbers = facts.nonTabularNumbers.slice(0, 15);
	return facts;
};

await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const report = { base, measuredAt: new Date().toISOString(), shots: [] };
let failed = false;
for (const route of routes) {
	for (const [vpName, viewport] of Object.entries(viewports)) {
		for (const theme of themes) {
			const context = await browser.newContext({ viewport, colorScheme: theme === "dark" ? "dark" : "light", deviceScaleFactor: 1});
			await context.addInitScript(([k, t]) => { try { localStorage.setItem(k, t); } catch {} }, [themeKey, theme]);
			const page = await context.newPage();
			const consoleErrors = [];
			page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 200)); });
			page.on("pageerror", (e) => consoleErrors.push(String(e).slice(0, 200)));
			const name = `${route.replace(/^\/|\/$/g, "").replace(/\//g, "_") || "home"}-${vpName}-${theme}`;
			try {
				const res = await page.goto(new URL(route, base).toString(), { waitUntil: "networkidle", timeout: 60000 });
				await page.waitForTimeout(wait);
				if (click) {
					await page.locator(click).first().click({ timeout: 10000 });
					await page.waitForTimeout(600);
				}
				const file = path.join(out, `${name}.png`);
				await page.screenshot({ path: file, fullPage });
				const facts = await page.evaluate(measure);
				report.shots.push({ name, route, viewport: vpName, theme, status: res?.status(), file, consoleErrors, ...facts });
				console.log(`ok ${name} status=${res?.status()} contrastFails=${facts.contrastFails.length} overflow=${facts.horizontalOverflow} consoleErrors=${consoleErrors.length}`);
			} catch (err) {
				failed = true;
				console.log(`fail ${name} ${String(err.message).split("\n")[0]}`);
			}
			await context.close();
		}
	}
}
await browser.close();
await writeFile(path.join(out, "report.json"), JSON.stringify(report, null, 2));
process.exit(failed ? 1 : 0);
