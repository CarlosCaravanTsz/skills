# QA rubric

`qa-render.mjs` checks the automated IDs and copies this file to `<qa dir>/rubric.md`. Fill in that copy. `--final` passes only when every critical line reads `[x]` or `[n/a: <reason>]`.

## Automated (qa-render.mjs, report.md)

| ID | Critical | Check |
| --- | --- | --- |
| FMT-1 | yes | Width and height match beats.json `size` |
| FMT-2 | yes | Duration within 0.15 s of beats.json `duration` |
| FMT-3 | | fps matches beats.json |
| TXT-1 | yes | Legible words (OCR, box height >= `text.legibleMinHeightPct`) per frame <= `text.wordsPerFrameMax` (12, locked: reduce the visible UI, never raise the limit) |
| TXT-2 | | Each beat with copy shows text >= `text.headlineMinHeightPct` of frame height |
| TXT-3 | | Each beat's copy is readable for words x `secondsPerWord` + `readPadSeconds` (OCR can miss stylized type; confirm in frames) |
| SAFE-1 | | Legible words stay inside the safe margin for the aspect (`safeAreaPct`); text cut by the frame edge fails here |
| DATA-1 | yes | No test data, error states, raw ids, `FILL` or real emails (OCR of every frame and visible HTML text) |
| MOT-1 | yes | No transform tween with a linear ease in the composition source |
| TYPE-1 | yes | At most 2 font families in the composition source |
| TOK-1 | | Scene styles use token variables, not hex literals (a token change must restyle every scene) |
| CUT-1 | yes | Every hard cut (scene score > `cuts.sceneThreshold`) sits on a beat boundary |
| PACE-1 | | No static hold longer than `timing.deadShotMaxSeconds` |
| AUD-1 | yes | Audio stream present and above `audio.meanVolumeMinDb`, or beats.json `audio: "mute"` with a reason |
| AUD-2 | | Peak <= `audio.peakMaxDb`; mean inside `audio.meanVolumeTargetDb` |
| AUD-4 | yes (`--final`) | Music is a licensed library track, not the synthesized placeholder bed (tag or waveform correlation >= 0.9, on the music source and on the render audio), and `audio/LICENSE.md` has Library, Track and Licence filled. N/A for `audio: "mute"` |
| SHEET-4 | yes | beats.json `limits` does not raise `text.wordsPerFrameMax` above 12 |

## Manual: critical

Answer from `sheet.jpg`, every `transitions/*.jpg` strip and the 2 fps `frames/`.

- [ ] **DENSE-1** (critical) No full dense screen and no table or wall of UI text; only the hero component is readable, the rest is dimmed, blurred, skeleton or out of frame.
- [ ] **CUT-2** (critical) Every transition strip shows its anchor from beats.json (shared element, color or motion carried across); no dry cut, no plain crossfade.
- [ ] **DEPTH-1** (critical) No flat capture: shadow, layers, focus or slight perspective on every UI shot.
- [ ] **COLOR-1** (critical) One accent color across the film; neutrals carry everything else.
- [ ] **CLOSE-2** (critical) Close is centered: the mark is performed (not faded in), wordmark, one CTA line held >= 2 s.
- [ ] **REAL-1** (critical) Rebuilt UI uses the product's real components and labels; data is fake and clean; no invented features, metrics or testimonials.
- [ ] **REV-1** (critical) You looked at the sheet, every transition strip and every 2 fps frame of this render. The delivery note lists the human real-speed review with sound as pending.

## Manual: polish

- [ ] **PACE-2** A visible change every 1.5 to 3 s.
- [ ] **MOT-2** Groups stagger 60 to 120 ms; fast moves carry motion blur; exits are shorter than entrances.
- [ ] **FOCUS-1** The key element gets the focus treatment (ring, light or dim of the rest).
- [ ] **CURSOR-1** The cursor is visible, moves with intent, and its click causes the next change on the same frame.
- [ ] **DATA-2** Fake data is coherent: names, dates, amounts and states agree across beats.
- [ ] **AUD-3** SFX land on visible actions; music sits 6 to 10 dB under SFX; one hit on the payoff.
- [ ] **THUMB-1** Frame 0 already shows the title or the key image (social thumbnail).
