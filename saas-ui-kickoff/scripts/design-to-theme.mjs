#!/usr/bin/env node
// Map DESIGN.md tokens (DTCG export) onto a component library's CSS variables.
// Usage:
//   npx @google/design.md@0.4.0 export --format dtcg DESIGN.md > design-tokens.json
//   node design-to-theme.mjs design-tokens.json shadcn > app/design-theme.css   # ReUI / shadcn
//   node design-to-theme.mjs design-tokens.json heroui > app/design-theme.css   # HeroUI v3
//   node design-to-theme.mjs design-tokens.json headless > src/design-theme.css # UI SDK, Effect UI, plain CSS (--ds-* vars)
// Token names it reads (flat, as in the saas-premium template):
//   primary on-primary accent on-accent error success warning
//   background surface surface-muted on-surface on-surface-muted border border-strong
//   dark-<any of the above> (optional; dark-primary defaults to dark-on-surface)
//   rounded.md, typography.body-md.fontFamily, typography.mono-sm.fontFamily
import { readFileSync } from "node:fs";

const [file, target] = process.argv.slice(2);
if (!file || !["shadcn", "heroui", "headless"].includes(target)) {
	console.error("usage: node design-to-theme.mjs <design-tokens.json> <shadcn|heroui|headless>");
	process.exit(2);
}
const t = JSON.parse(readFileSync(file, "utf8"));
const colors = {};
for (const [k, v] of Object.entries(t.color ?? {})) if (!k.startsWith("$")) colors[k] = v.$value?.hex ?? v.$value;
const dim = (v) => (v ? `${v.$value.value}${v.$value.unit}` : undefined);
const radius = dim(t.rounded?.md) ?? "8px";
// shadcn derives rounded-md as --radius * 0.8, so --radius = md / 0.8 keeps rounded-md equal to DESIGN.md rounded.md.
const shadcnRadius = `${Math.round((parseFloat(radius) / 0.8) * 100) / 100}${radius.replace(/[0-9.]/g, "")}`;
const fam = (name) => {
	const f = t.typography?.[name]?.$value?.fontFamily;
	return Array.isArray(f) ? f[0] : f;
};
const sans = fam("body-md");
const mono = fam("mono-sm");

const need = ["primary", "on-primary", "accent", "background", "surface", "surface-muted", "on-surface", "on-surface-muted", "border"];
const missing = need.filter((k) => !colors[k]);
if (missing.length) {
	console.error(`missing color tokens: ${missing.join(", ")}`);
	process.exit(1);
}
const mode = (dark) => {
	const c = (k) => (dark ? colors[`dark-${k}`] : undefined) ?? colors[k];
	const primary = dark ? colors["dark-primary"] ?? colors["dark-on-surface"] ?? c("primary") : c("primary");
	const onPrimary = dark ? colors["dark-on-primary"] ?? colors["dark-background"] ?? c("on-primary") : c("on-primary");
	return { c, primary, onPrimary };
};
const tone = (color, dark) => (color ? `color-mix(in oklab, ${color} ${dark ? "75%, white" : "70%, black"})` : undefined);
const block = (sel, pairs) => `${sel} {\n${pairs.filter(([, v]) => v).map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}\n`;

const out = [`/* Generated from DESIGN.md by design-to-theme.mjs (${target}). Edit DESIGN.md, then regenerate.\n   Fonts: load "${sans ?? "sans"}" as --font-sans and "${mono ?? "mono"}" as --font-mono (next/font or @fontsource). */\n`];
if (target === "shadcn") {
	for (const dark of [false, true]) {
		const { c, primary, onPrimary } = mode(dark);
		// Doubled :root raises specificity so :root/.dark blocks that `shadcn add` writes into globals.css cannot override DESIGN.md.
		out.push(block(dark ? ":root:root.dark" : ":root:root", [
			["--background", c("background")], ["--foreground", c("on-surface")],
			["--card", c("surface")], ["--card-foreground", c("on-surface")],
			["--popover", c("surface")], ["--popover-foreground", c("on-surface")],
			["--primary", primary], ["--primary-foreground", onPrimary],
			["--secondary", c("surface-muted")], ["--secondary-foreground", c("on-surface")],
			["--muted", c("surface-muted")], ["--muted-foreground", c("on-surface-muted")],
			["--accent", c("surface-muted")], ["--accent-foreground", c("on-surface")],
			// ReUI semantics: <status>-foreground is status-tinted TEXT on a status/10 background (darker in light, lighter in dark).
			["--destructive", c("error")], ["--destructive-foreground", tone(c("error"), dark)],
			["--success", c("success")], ["--success-foreground", tone(c("success"), dark)],
			["--warning", c("warning")], ["--warning-foreground", tone(c("warning"), dark)],
			["--info", c("accent")], ["--info-foreground", tone(c("accent"), dark)],
			["--invert", c("on-surface")], ["--invert-foreground", c("background")],
			["--border", c("border")], ["--input", c("border-strong") ?? c("border")], ["--ring", c("accent")],
			["--chart-1", c("accent")], ["--chart-2", c("on-surface-muted")], ["--chart-3", c("success")], ["--chart-4", c("warning")], ["--chart-5", c("border-strong")],
			["--sidebar", c("background")], ["--sidebar-foreground", c("on-surface")],
			["--sidebar-primary", primary], ["--sidebar-primary-foreground", onPrimary],
			["--sidebar-accent", c("surface-muted")], ["--sidebar-accent-foreground", c("on-surface")],
			["--sidebar-border", c("border")], ["--sidebar-ring", c("accent")],
			...(dark ? [] : [["--radius", shadcnRadius]]),
		]));
	}
} else if (target === "headless") {
	// Library-neutral --ds-* variables for headless libraries. Dark applies on .dark / [data-theme=dark],
	// or on the OS setting unless the page forces .light / [data-theme=light].
	const scale = (group, prefix) => Object.entries(t[group] ?? {}).filter(([k]) => !k.startsWith("$")).map(([k, v]) => [`--ds-${prefix}-${k}`, dim(v)]);
	const type = Object.entries(t.typography ?? {}).flatMap(([k, v]) => {
		const x = v.$value ?? {};
		const px = (d) => (d && typeof d === "object" ? `${d.value}${d.unit}` : d);
		return [[`--ds-text-${k}`, px(x.fontSize)], [`--ds-leading-${k}`, x.lineHeight != null ? String(px(x.lineHeight)) : undefined], [`--ds-weight-${k}`, x.fontWeight != null ? String(x.fontWeight) : undefined], [`--ds-tracking-${k}`, px(x.letterSpacing)]];
	});
	const colorsFor = (dark) => {
		const { c, primary, onPrimary } = mode(dark);
		return [
			["--ds-bg", c("background")], ["--ds-surface", c("surface")], ["--ds-surface-muted", c("surface-muted")],
			["--ds-fg", c("on-surface")], ["--ds-fg-muted", c("on-surface-muted")],
			["--ds-border", c("border")], ["--ds-border-strong", c("border-strong") ?? c("border")],
			["--ds-primary", primary], ["--ds-on-primary", onPrimary],
			["--ds-accent", c("accent")], ["--ds-on-accent", c("on-accent") ?? "#FFFFFF"], ["--ds-ring", c("accent")],
			["--ds-error", c("error")], ["--ds-success", c("success")], ["--ds-warning", c("warning")],
			["--ds-error-fg", tone(c("error"), dark)], ["--ds-success-fg", tone(c("success"), dark)], ["--ds-warning-fg", tone(c("warning"), dark)],
			["color-scheme", dark ? "dark" : "light"],
		];
	};
	out.push(block(":root", [
		...colorsFor(false), ...scale("rounded", "radius"), ...scale("spacing", "space"), ...type,
		["--ds-font-sans", sans ? `"${sans}", ui-sans-serif, system-ui, sans-serif` : "ui-sans-serif, system-ui, sans-serif"],
		["--ds-font-mono", mono ? `"${mono}", ui-monospace, monospace` : "ui-monospace, monospace"],
		["--ds-duration", "150ms"], ["--ds-ease", "cubic-bezier(0.2, 0, 0, 1)"],
	]));
	out.push(block('.dark,\n[data-theme="dark"]', colorsFor(true)));
	out.push(`@media (prefers-color-scheme: dark) {\n${block(':root:not(.light):not([data-theme="light"])', colorsFor(true)).replace(/^/gm, "  ")}}\n`);
} else {
	out.push("@layer theme {\n");
	// HeroUI derives shapes from --radius: cards/modals/buttons = 3x, menus/chips/tables = 2x, fields = --field-radius.
	// --radius = rounded.lg / 3 makes cards = lg and menus = 2/3 lg (≈ md); fields and buttons are pinned to rounded.md below.
	const lg = dim(t.rounded?.lg) ?? `${parseFloat(radius) * 1.5}px`;
	const heroRadius = `${Math.round((parseFloat(lg) / 3) * 100) / 100}${lg.replace(/[0-9.]/g, "")}`;
	out.push(block(":root", [["--accent", colors.accent], ["--accent-foreground", colors["on-accent"] ?? "#FFFFFF"], ["--focus", colors.accent], ["--radius", heroRadius], ["--field-radius", radius]]));
	for (const dark of [false, true]) {
		const { c } = mode(dark);
		out.push(block(dark ? '.dark,\n[data-theme="dark"]' : ':root,\n.light,\n[data-theme="light"]', [
			["--background", c("background")], ["--foreground", c("on-surface")],
			["--surface", c("surface")], ["--surface-foreground", c("on-surface")],
			["--overlay", c("surface")], ["--overlay-foreground", c("on-surface")],
			["--background-secondary", c("surface-muted")],
			["--surface-secondary", c("surface-muted")], ["--surface-secondary-foreground", c("on-surface")],
			["--default", c("surface-muted")], ["--default-foreground", c("on-surface")],
			["--muted", c("on-surface-muted")], ["--link", c("accent")],
			["--border", c("border")], ["--separator", c("border")],
			["--field-background", c("surface")], ["--field-border", c("border-strong") ?? c("border")],
			["--danger", c("error")], ["--success", c("success")], ["--warning", c("warning")],
			...(dark ? [["--accent", c("accent")], ["--focus", c("accent")]] : []),
		]));
	}
	out.push("}\n");
	out.push(`@layer components {\n  .button,\n  .toggle-button {\n    border-radius: ${radius};\n  }\n}\n`);
	// HeroUI paints primary buttons with --accent. When DESIGN.md's primary (ink) differs from its accent, repaint them.
	if (colors.primary && colors.primary.toLowerCase() !== colors.accent.toLowerCase()) {
		out.push(`@layer components {\n  .button--primary {\n    --button-bg: var(--foreground);\n    --button-bg-hover: color-mix(in oklab, var(--foreground) 88%, var(--background));\n    --button-bg-pressed: color-mix(in oklab, var(--foreground) 80%, var(--background));\n    --button-fg: var(--background);\n  }\n  .button--secondary {\n    --button-fg: var(--foreground);\n  }\n}\n`);
	}
}
process.stdout.write(out.join("\n"));
