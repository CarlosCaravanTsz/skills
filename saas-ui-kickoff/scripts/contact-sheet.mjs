#!/usr/bin/env node
// Build one contact-sheet PNG per view: options side by side, desktop shot + mobile shot, labeled A/B/C,
// the recommended one marked. Uses only Playwright (the saas-ui-audit install); run it from .ui-audit/.
// Input shots come from saas-ui-audit screenshot.mjs run on /_options/<view>/<a|b|c> (desktop + mobile, --full 0).
// Usage:
//   node contact-sheet.mjs --shots .ui-audit/options --view pipeline --theme light \
//     --option "a=Stage board|@reui/solution-crm-7" --option "b=Deal grid|@reui/data-grid-base-3" \
//     --option "c=Forecast lanes|@reui/solution-crm-8" --recommended a --title "CRM · Pipeline" \
//     --out .ui-audit/options/pipeline-contact-sheet.png
// Expects <shots>/_options_<view>_<x>-desktop-<theme>.png and -mobile-<theme>.png. Exit 1 if any is missing.
import { chromium } from "playwright";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const one = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const many = (k) => argv.flatMap((a, i) => (a === `--${k}` ? [argv[i + 1]] : []));
const shots = one("shots", ".ui-audit/options");
const view = one("view");
const theme = one("theme", "light");
const recommended = one("recommended");
const title = one("title", view);
const out = one("out", path.join(shots, `${view}-contact-sheet.png`));
const options = many("option").map((o) => {
	const [key, rest = ""] = o.split("=");
	const [label, source = ""] = rest.split("|");
	return { key: key.trim().toLowerCase(), label: label.trim(), source: source.trim() };
});
if (!view || options.length < 2 || options.length > 3) {
	console.error("usage: --view <name> --option \"a=Label|source\" (2-3 options) [--recommended a] [--theme light] [--shots dir] [--out file]");
	process.exit(2);
}
const file = (key, vp) => path.join(shots, `_options_${view}_${key}-${vp}-${theme}.png`);
const missing = options.flatMap((o) => ["desktop", "mobile"].map((vp) => file(o.key, vp))).filter((f) => !existsSync(f));
if (missing.length) {
	console.error(`missing shots:\n  ${missing.join("\n  ")}`);
	process.exit(1);
}
const data = (f) => `data:image/png;base64,${readFileSync(f).toString("base64")}`;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const tiles = options.map((o) => `
  <figure class="tile${o.key === recommended ? " rec" : ""}">
    <figcaption>
      <span class="key">${o.key.toUpperCase()}</span>
      <span class="label">${esc(o.label)}</span>
      ${o.key === recommended ? '<span class="badge">Recommended</span>' : ""}
      <span class="src">${esc(o.source)}</span>
    </figcaption>
    <div class="shots">
      <img class="desk" src="${data(file(o.key, "desktop"))}" alt="">
      <img class="mob" src="${data(file(o.key, "mobile"))}" alt="">
    </div>
  </figure>`).join("");
const html = `<!doctype html><html><head><style>
  * { box-sizing: border-box; margin: 0; }
  body { background: #f3f4f6; font: 14px/1.4 ui-sans-serif, system-ui, sans-serif; color: #1c1d1f; padding: 24px; width: max-content; }
  h1 { font-size: 18px; font-weight: 600; margin-bottom: 16px; }
  h1 small { font-weight: 400; color: #646a75; margin-left: 8px; }
  .row { display: flex; gap: 16px; }
  .tile { background: #fff; border: 1px solid #e6e7ea; border-radius: 12px; padding: 12px; }
  .tile.rec { border: 2px solid #171717; }
  figcaption { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
  .key { display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 6px; background: #171717; color: #fff; font-weight: 600; }
  .label { font-weight: 600; }
  .badge { font-size: 12px; font-weight: 500; padding: 2px 8px; border-radius: 6px; background: #171717; color: #fff; }
  .src { margin-left: auto; color: #646a75; font: 12px ui-monospace, monospace; }
  .shots { display: flex; gap: 10px; align-items: flex-start; }
  img { display: block; border: 1px solid #e6e7ea; border-radius: 6px; object-fit: cover; object-position: top; }
  .desk { width: 576px; height: 360px; }
  .mob { width: 156px; height: 338px; }
</style></head><body><h1>${esc(title)}<small>${theme} · desktop 1440 + mobile 390</small></h1><div class="row">${tiles}</div></body></html>`;
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: "load" });
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log(`ok ${out}`);
