# Render stack

Checked on 2026-12-09 against the npm registry and each project's license file. Re-check versions with `npm view <package> version license` before pinning a new project.

| Package | Version | License | Role |
| --- | --- | --- | --- |
| `hyperframes` (HeyGen) | 0.10.29 | Apache-2.0 | Default engine: HTML + GSAP timeline, rendered frame by frame to MP4. Needs Node >= 22.19.0 and FFmpeg |
| `gsap` | 3.15.x (HyperFrames loads 3.15.0 from jsDelivr) | GSAP Standard "No Charge" License (Webflow): free on any website or app, commercial included; bars use in no-code visual animation builders that compete with Webflow | Timelines inside HyperFrames compositions |
| `remotion`, `@remotion/cli` | 4.0.549 | Remotion License (source-available, not OSI) | Alternative engine: React components rendered to MP4 |
| `playwright` | 1.65.2 | Apache-2.0 | `capture-ui.mjs`: real-product captures and computed styles |
| `tesseract.js` | 7.0.0 | Apache-2.0 | OCR in `analyze-reference.mjs` and `qa-render.mjs`; downloads `eng.traineddata` on first run |
| FFmpeg / ffprobe | 7.x | LGPL/GPL build of the OS | Scene detection, freeze detection, loudness, frames, contact sheets, placeholder audio |

## Default: HyperFrames

Reasons, in order:

1. Apache-2.0 with no company-size clause. Any team can render commercial videos.
2. A composition is plain HTML and CSS. The rebuilt product UI is the same HTML a Playwright capture measures, so fidelity checks compare like with like.
3. Rendering seeks a paused timeline frame by frame, so two renders of the same files are identical.
4. `npx hyperframes check --json` catches overlap, occluded text, contrast, type floor, unread lines and silent SFX before the render. The test run used it to find 8 layout errors.
5. The catalog already ships the `hyperframes` and `hyperframes-cli` skills (`skills/media/heygen-com/`). Read their Contract section when you edit compositions.

Commands used by this skill:

```bash
npx -y hyperframes@0.10.29 init video --skip-skills --non-interactive --example blank
npx -y hyperframes@0.10.29 lint
npx -y hyperframes@0.10.29 check --json
npx -y hyperframes@0.10.29 snapshot --at 0,3.5,7.5
npx -y hyperframes@0.10.29 render --quality draft --start 3 --end 7 -o ../spike-a.mp4
npx -y hyperframes@0.10.29 render --quality looks -o renders/promo.mp4
```

- `--skip-skills` stops `init` from installing skills globally.
- Pin the exact version in every command. A floating `hyperframes` changes renders between runs.
- There is no 4:5 preset. Set `data-width="1080" data-height="1350"` by hand.
- Measured on the test box (8 cores): 20 s at 1080p30 rendered in 14 s with `--quality looks`; a 4 s draft spike took 7 to 16 s.

## Alternative: Remotion

Pick Remotion when the product UI already exists as React components you can import, or the team already runs Remotion.

License terms (Remotion License, `LICENSE.md` in remotion-dev/remotion; the file says the terms change slightly in Remotion 5.0):

| Who | Terms |
| --- | --- |
| Individuals, for-profit organizations with up to 3 employees, non-profits, anyone evaluating | Free License: commercial and non-commercial video creation allowed |
| Any other for-profit organization | Company License required (paid; pricing at remotion.dev/docs/license/pricing) |
| Everyone | Selling, renting or relicensing a derivative of Remotion itself is not allowed |

Ask the user which tier applies before you pick Remotion for a company project.

Mapping from this skill to Remotion:

| This skill | Remotion |
| --- | --- |
| One world per sub-composition | One `<Sequence from durationInFrames>` per world inside one `<Composition>` |
| beats.json `start`/`end` | `Math.round(start * fps)` frames |
| Arrival springs | `spring({ frame, fps, config: { damping: 14 } })` (damping ratio 0.7 to 0.85 reads premium) |
| Eased camera | `interpolate(frame, [a, b], [1, 1.4], { easing: Easing.inOut(Easing.cubic), extrapolateLeft: "clamp", extrapolateRight: "clamp" })` |
| MOT-1 | `interpolate` is linear without `easing`. Pass `easing` on every transform; `qa-render.mjs` only flags `Easing.linear` |
| Audio clips | `<Audio src={staticFile("audio/bed.wav")} volume={0.5} />` inside a `<Sequence>` |
| Render | `npx remotion render <CompositionId> renders/promo.mp4` |

Scaffold: the catalog skill `saas-product-demo-video` (`skills/media/noamdorr/`) ships a Remotion project. Keep this skill's `beats.json`, `analyze-reference.mjs` and `qa-render.mjs`: they read only the MP4 and the source files, so they work with either engine.
