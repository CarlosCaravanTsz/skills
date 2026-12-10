---
name: saas-promo-video
description: Use when asked for a SaaS promo, launch, teaser or feature video built with code (16:9, 9:16, 4:5 or 1:1). Measures the user's reference videos into a beat sheet, rebuilds the product UI with clean fake data, renders with HyperFrames (Remotion as alternative) and gates the MP4 with frame-level QA and a critical rubric.
---

# SaaS promo video

Output, in a video folder outside the product code (default `marketing/<video-slug>/`):

- `video/renders/promo.mp4`, rendered from `video/` (HyperFrames project)
- `video/beats.json` (story, copy, QA targets) and `video/beats.md` (the same as a table)
- `video/qa/report.md` reading `PASS` with `--final`, plus `qa/sheet.jpg` and `qa/rubric.md`
- the delivery note from Step 9

Precedence when rules conflict: measured user references > beats.json `limits` > `scripts/rules.json` defaults > the `hyperframes` skill's motion defaults. One exception: `text.wordsPerFrameMax` (12 legible words per frame) is locked; references and `limits` may only tighten it. Two deliberate differences from `hyperframes` `references/types/launch.md`: a rebuilt component with fake data is allowed when it reproduces the product's real components and labels (REAL-1), and slight perspective is allowed on device or window layers when the references use it.

## Hard rules

- Never publish, post or upload. Deliver files and stop.
- No real customer data or PII. No invented features, metrics or testimonials. A fictional product only when the user asks for one.
- Read the product code; never change it. Everything lives in the video folder.
- Reference videos, their frames and `refs-analysis/` stay out of git (third-party copyright). Final music is a track from a licensed music library, recorded in `audio/LICENSE.md`.
- Logos come from the brand's own files. Missing logo: wordmark text only, flagged in the delivery note.
- Legible words per frame: 12 at most, UI text included (TXT-1, critical). UI-heavy references measured 27 to 66 (p90); this skill deliberately enforces 12, so reduce the visible UI (crop, zoom, blur, fewer rows) instead of raising the limit.
- Never write tokens, keys or credentials into any file. Signed-in captures use a Playwright `storageState` file the user creates; keep it out of git.

## Requirements

| Tool | Version | Check |
| --- | --- | --- |
| Node | >= 22.19 (tested 24.22.1) | `node -v` |
| FFmpeg + ffprobe | 7.x (tested 7.1.5) | `ffmpeg -version \| head -1` |
| HyperFrames CLI | 0.10.29 via npx, Apache-2.0 | `npx -y hyperframes@0.10.29 --version` |
| Chrome for HyperFrames | any; `npx -y hyperframes@0.10.29 doctor` reports it | `npx -y hyperframes@0.10.29 doctor` |
| Playwright + Chromium | 1.65.2 (tools folder) | `(cd .promo-video && npx playwright --version)` |
| tesseract.js | 7.0.0 (tools folder) | `ls .promo-video/node_modules/tesseract.js` |
| Network | jsDelivr (GSAP), Google Fonts, tesseract `eng.traineddata` on first OCR run | |

No environment variables are needed. Versions, licenses and the Remotion company-license terms: [references/stack.md](references/stack.md).

## Step 0. Set up the video folder

```bash
mkdir -p marketing/<video-slug> && cd marketing/<video-slug>
npx -y hyperframes@0.10.29 init video --skip-skills --non-interactive --example blank
cp -r <this skill>/templates/hyperframes/. video/
mkdir -p .promo-video && cp <this skill>/scripts/* <this skill>/references/qa-rubric.md .promo-video/
(cd .promo-video && npm install && npx playwright install chromium)
bash .promo-video/make-audio.sh video/assets/audio 20   # placeholder audio so lint resolves every <audio> src; Step 7 replaces it
printf '.promo-video/\nrefs/\nrefs-analysis/\nspikes/\nvideo/renders/\nvideo/qa/\nvideo/.hyperframes/\n' >> .gitignore
# Track file only if its licence forbids redistribution (see audio/LICENSE.md, "Commit track"):
# printf 'audio/*\n!audio/LICENSE.md\nvideo/assets/audio/bed.*\n' >> .gitignore
```

Done when `npx -y hyperframes@0.10.29 lint` inside `video/` prints `0 errors`.

## Step 1. Collect the inputs

Ask once for anything missing in this list, then continue with the default.

| Input | Default when missing |
| --- | --- |
| One-sentence message and audience | Stop: ask. The video needs one message |
| Product name and logo file (SVG or PNG, transparent) | Wordmark text, flagged |
| Accent + 2 neutrals | `DESIGN.md` tokens if present, else the product's accent from `capture-ui.mjs` |
| Type: 1 sans, optional 1 serif | The product's UI font, else Inter (bundled in HyperFrames) |
| Format and duration | 16:9 1920x1080, 30 fps; feature 15 to 25 s, teaser about 15 s, showcase 30 to 45 s |
| Music and SFX | Drafts and spikes: `scripts/make-audio.sh` placeholder bed and SFX, flagged. Final delivery: a licensed music library track plus `audio/LICENSE.md` (Step 7); ask the user for both |
| 1 to 3 reference videos (MP4) | Stop: ask. The analysis drives the rhythm |
| The 2 or 3 key screens and the star flow | Read the product code and run the app; capture with `capture-ui.mjs` |
| CTA: date, "available now", URL or question | "Available now" + product URL |
| What not to show | Real customer data, PII, invented metrics and testimonials |

## Step 2. Measure the references

Copy each reference to `refs/`, then run:

```bash
node .promo-video/analyze-reference.mjs refs/<name>.mp4 --out refs-analysis/<name>
```

It writes `analysis.md` (format, hard cuts, beat lengths, static holds, legible words per frame, on-screen text timing, loudness), `sheet.jpg`, `key/shot_NN.jpg`, `spectrogram.png` and `frames/` at 2 fps.

Open `sheet.jpg` and the key frames. Done when you can write, for every beat of every reference, what it shows, the camera move and how it hands over to the next beat. That text goes into beats.json `references[].notes` in Step 3.

## Step 3. Write the beat sheet

```bash
node .promo-video/beats.mjs init --ref refs-analysis/<a>/analysis.json [--ref ...] --duration 20 --aspect 16:9 --proofs 3 --out video/beats.json
```

`--proofs` is the number of product actions the story shows. Without it the count follows the references' median beat length. Replace every `FILL`: message, style, CTA, reference notes, and per beat `intent` (action -> result), `visual` (one hero component), `camera`, `text`, `transition.anchor`, `sfx`. Filled example for a fictional product: `templates/beats.example.json`. Rules behind the checks: [references/principles.md](references/principles.md).

```bash
node .promo-video/beats.mjs check video/beats.json
node .promo-video/beats.mjs md video/beats.json > video/beats.md
```

Done when `check` prints `PASS`. Show `beats.md` to the user and wait for approval, unless they asked for no stops.

## Step 4. Spike style directions

1. Write 3 directions in words: ground (light or dark), accent, type, transition kind.
2. Copy `video/` to `spikes/a/`, `spikes/b/` (and `c/`). Change only the `:root` tokens in each `index.html`.
3. Render one proof beat per direction: `(cd spikes/a && npx -y hyperframes@0.10.29 render --quality draft --start <beat start> --end <beat end> -o ../spike-a.mp4)`.
4. Put one frame of each side by side: `ffmpeg -ss 2 -i spikes/spike-a.mp4 -frames:v 1 spikes/a.jpg`, then `ffmpeg -i spikes/a.jpg -i spikes/b.jpg -filter_complex hstack spikes/spikes.jpg`.

The user picks. With no stops, pick the direction closest to the references and say why. Record it in beats.json `style.direction`. A spike that shows broken colors means a scene still has a hard-coded color: move it into a token.

## Step 5. Rebuild the hero UI

```bash
node .promo-video/capture-ui.mjs --url <local app url> --selector "<hero component selector>" --name <view> --out ui-capture
```

It saves a 2x PNG and `<view>.styles.json` (fonts, sizes, colors, radii). Rebuild only the hero component inside `video/compositions/product.html`:

- Same components, labels and layout as the capture. Fonts, colors and radii from `styles.json`, through the `:root` tokens.
- Fixed px sizes. Body text 26 px or more at 1080p, larger after a push.
- Clean fake data (principles.md, Product UI). Three rows or fewer readable at once. Keep every sampled frame at 12 legible words or fewer, UI text included (TXT-1).
- Navigation and everything outside the hero: skeleton bars (`.sk`), dim or blur.

## Step 6. Compose

The templates hold one world per file: `hook.html`, `product.html` (every proof beat that shares the UI, one camera), `close.html`. `index.html` mounts them and holds the audio.

1. Copy every beat's start and end from beats.json into the hosts' `data-start` and `data-duration`, and into `tl.addLabel` in `product.html` (local time = absolute time - host start).
2. Build each beat with the helpers in `product.html`: `push(sel, scale, at, dur, dy)`, `ring(sel, at, until)`, `click(sel, at)`, `caption(id, at, until)`.
3. Make each beat boundary show its `transition.anchor`: the same element at the same place and scale on both sides, or a light shift on the shared ground.
4. For 9:16, 4:5 or 1:1, change the sizes listed at the top of `index.html` and `CX`/`CY` in `product.html`, and keep the window at 90% of the canvas width or less.

| Aspect | Size | Safe margin | Headline |
| --- | --- | --- | --- |
| 16:9 | 1920x1080 | 5% | 100 to 124 px |
| 9:16 | 1080x1920 | 8% | 84 to 110 px |
| 4:5 | 1080x1350 | 6% | 80 to 100 px |
| 1:1 | 1080x1080 | 6% | 80 to 100 px |

Loop until clean:

```bash
cd video
npx -y hyperframes@0.10.29 lint
npx -y hyperframes@0.10.29 check --json > .check.json   # "ok": true required
npx -y hyperframes@0.10.29 snapshot --at <mid-point of every beat>
```

Fix every `check` error. Mark intentional overlap or overflow with `data-layout-allow-overlap` or `data-layout-allow-overflow` on the element itself, never on the scene root. An acceptable warning: `text_below_floor` on the establishing shot when the push starts within 1 s.

## Step 7. Add sound

The synthesized bed from `make-audio.sh` is a placeholder for drafts and spikes only. A final delivery uses a track from a licensed music library. The synthesized SFX may ship.

```bash
bash .promo-video/make-audio.sh video/assets/audio <duration>
```

Re-run it with the final duration. It writes `bed.wav` (placeholder, tagged `comment=saas-promo-video:placeholder-bed`), `click.wav`, `whoosh.wav`, `pop.wav` and `hit.wav`, made from ffmpeg tones and noise.

Before the final render, unless beats.json says `audio: "mute"`:

1. Ask the user for the licensed track file and its licence info: library name, track id or title, licence type or proof (order or licence id, licence PDF), and whether the licence allows committing the track.
2. Copy the track over the music source named in beats.json `style.music` (default `video/assets/audio/bed.wav`), trimmed or faded to the video duration.
3. Copy `templates/audio/LICENSE.md` to `audio/LICENSE.md` next to `video/` and fill every field. Commit `audio/LICENSE.md`. Add the track file to `.gitignore` when the licence forbids redistribution.
4. Re-render after swapping the music.

No track yet: keep the placeholder, deliver as a draft, and list `music` under Placeholders. The `--final` gate fails on it (AUD-4).

Place one `<audio>` clip per visible action in `index.html`, at the absolute time of that action, all on one lane. One `hit` lands on the payoff. A silent film needs beats.json `audio: "mute"` with `audioReason`.

## Step 8. Render and gate

```bash
(cd video && npx -y hyperframes@0.10.29 render --quality looks -o renders/promo.mp4)
node .promo-video/qa-render.mjs video/renders/promo.mp4 --beats video/beats.json --src video --out video/qa
```

`qa-render.mjs` checks format, OCR word counts, text size and safe area, banned test data, linear eases, font families, color tokens, unplanned hard cuts, static holds and loudness. It writes `qa/sheet.jpg`, `qa/transitions/<beat>-to-next.jpg` (1 s at 10 fps around every boundary) and `qa/rubric.md`. Check IDs: [references/qa-rubric.md](references/qa-rubric.md).

1. Fix every critical FAIL at its source: copy in beats.json, layout or timing in the composition, levels in `index.html`. Re-render and re-run. Stop after 3 rounds and list what still fails.
2. Open `sheet.jpg`, every transition strip and the frames. Mark each line of `qa/rubric.md` `[x]`, or `[n/a: <reason>]`, or leave it open and write why under Notes.
3. Run the gate:

```bash
node .promo-video/qa-render.mjs video/renders/promo.mp4 --beats video/beats.json --src video --out video/qa --final && echo RENDER-PASSED
```

Done when it prints `RENDER-PASSED`. With `--final`, AUD-4 also fails while the music is the placeholder bed or `audio/LICENSE.md` is missing or incomplete (N/A when beats.json says `audio: "mute"`). Never weaken a limit to pass. Raising a limit needs `limitsReason` in beats.json and a line in the delivery note, except `text.wordsPerFrameMax` (12, critical, locked): reduce the visible UI (crop, zoom, blur, fewer rows) instead.

## Step 9. Deliver

Reply with this block and stop:

```
Promo: <product> | <aspect> <size> | <duration> s | <fps> fps
File: video/renders/promo.mp4
Beat sheet: video/beats.md
QA: video/qa/report.md PASS (--final) | sheet: video/qa/sheet.jpg
Open polish items: <IDs and why>
Limits changed: <key: value, reason> | none
Placeholders: <logo | music (placeholder bed, draft only) | none>
Music: <library> / <track id or title> / <licence type or proof> (audio/LICENSE.md) | mute: <reason>
Pending: human review at real speed with sound before anyone publishes
Post copy (<language>): <one line, one hook, no claims beyond the video>
Source: video/ (HyperFrames <version>)
```
