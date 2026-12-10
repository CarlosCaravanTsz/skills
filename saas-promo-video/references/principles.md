# Principles

Rules for the story, copy, UI, camera, motion and sound. Numbers that a script checks live in `scripts/rules.json` (key names in backticks). A rule marked *default* is a proposed heuristic, not a measurement: calibrate it per project in beats.json `limits` with a `limitsReason`. A rule marked **locked** cannot be loosened. Measured values come from 9 analyzed references (see [inspiration.md](inspiration.md)).

## Story

| Rule | Check |
| --- | --- |
| One message per video: one feature, one promise or one date. More features means more videos in the same format. | beats.json `message` is one sentence (MSG-1) |
| Arc: hook, 1 to 4 proof beats, payoff, close. *default* | beats.mjs BEAT-2 |
| One beat is one idea and one visible change. A beat that needs two sentences becomes two beats or is cut. | TXT-2, BEAT-6 |
| A proof beat shows an action and its result: click, then the list updates. | `intent` names action -> result (BEAT-6) |
| A teaser may be emotional with little UI; a feature demo shows the flow and explains little. | judgment |

## On-screen copy

| Element | Limit | Key |
| --- | --- | --- |
| Headline per beat | 2 to 5 words, 8 at most. *default* | `text.headlineWordsMax`, `text.headlineWordsHardMax` |
| Subtext | 0 or 1 line, 15 words at most, only when the headline is not enough. *default* | `text.subtextWordsMax` |
| Chips | 3 at most, 3 words each. *default* | `text.chipsMax`, `text.chipWordsMax` |
| Legible words in one frame, UI included | 12. **critical, locked**: cannot be raised per project | `text.wordsPerFrameMax` (TXT-1) |
| Overlay words per 10 s | 16. *default* | `text.wordsPer10s` |
| Accent | One word or short phrase in the accent color per headline | COLOR-1 |
| Minimum time on screen | 0.4 s per word + 0.5 s. *default* | `text.secondsPerWord`, `text.readPadSeconds` |
| Legible size | Text box height >= 2.4% of frame height (26 px at 1080p) | `text.legibleMinHeightPct` |

UI-heavy references measured 27 to 66 legible words per frame (p90); this skill deliberately enforces 12, so reduce the visible UI (crop, zoom, blur, fewer rows) instead of raising the limit.

The UI on screen is not copy to read. Only the hero component is readable. Everything else is skeleton bars, dimmed, blurred or out of frame.

## Product UI

| Rule | Why |
| --- | --- |
| Rebuild the hero component in HTML and CSS with clean fake data. | No error states, no test data, full control of zoom, focus, type and per-element motion |
| Copy the real product's components, labels and layout. Take fonts, colors and radii from `capture-ui.mjs` output. | REAL-1: the video never shows a feature the product lacks |
| Use real captures only to check fidelity, or as the shot when the app state is already spotless. | A full screenshot is dense and flat |
| Fake data: invented names, round plausible amounts, coherent dates, one language. Emails only at `example.com`. | DATA-1, DATA-2 |
| Show one component. Establish the workspace for under 1 s, then push in. | DENSE-1 |
| Give windows and devices soft shadows and layers. Slight perspective only on device or window layers, and only when the references use it; keep a beat flat while its text is read. | DEPTH-1 |

## Camera and focus

| Move | How |
| --- | --- |
| Push to a component, not to the screen | `push(sel, scale, at)` in `templates/hyperframes/compositions/product.html`, scale 1.3 to 1.7 |
| Focus | Accent ring with glow (`ring()`), the rest dimmed |
| Cursor | Visible, enters from off-screen, moves with intent; its click causes the next change on the same frame (`click()`) |
| Anchors | A bubble, tooltip or pill shows the cause of a change |
| Keep the shot alive | Slow push of `motion.slowPushScale` over a beat, eased in and out. *default* |

## Transitions

Measured: at scene threshold 0.3, 7 of the 9 references have zero hard cuts. Prefer continuous transitions.

| Kind (beats.json `transition.type`) | Anchor example |
| --- | --- |
| `push` | The camera glides from one part of the same component to the next |
| `scale` | A row expands in place into its detail card |
| `morph` | A button becomes the menu; a counter becomes the logo mark |
| `light` | Ground color or glow shifts while the element stays |
| `match-cut` | Cut at the fastest frame of a move, same direction and speed on both sides |
| `cut` | Only with a shared element at the same position and scale on both sides |

Every boundary needs an anchor (CUT-0). An unplanned hard cut fails CUT-1. A plain crossfade fails CUT-2.

## Motion

| Rule | Value |
| --- | --- |
| Arrivals | `expo.out` or `power4.out`; objects with weight get a spring of `motion.overshootPct` overshoot (`back.out(1.2)` to `back.out(1.4)`). *default* |
| Camera and color floods | `power2.inOut`. Never linear (MOT-1) |
| Exits | `power3.in`, `motion.exitToEntryRatio` of the entry duration. *default* |
| Stagger | `motion.staggerMs` between items of a group. *default* |
| Motion blur | On moves faster than one object width per 200 ms: `data-motion-blur="on"` on the root (HyperFrames) |
| fps | 30 is enough for a feed; 60 when the engine renders it without breaking timing. Measured: 5 of 9 references are 60 fps |
| Landed titles | Hold still; move the camera or the next element instead |

## Timing

| Beat kind | Seconds |
| --- | --- |
| `hook` | `timing.hook` (1.5 to 3). *default* |
| `proof` | `timing.proof` (2 to 4). *default* |
| `headline` | `timing.headline` (1.5 to 2.5). *default* |
| `payoff` | `timing.payoff` (2 to 3). *default* |
| `close` | `timing.close` (2 to 3); the CTA line stays >= 2 s. *default* |
| Feature video | about 9 s; teaser about 15 s; showcase 35 to 50 s |

A visible change every 1.5 to 3 s; no static hold over `timing.deadShotMaxSeconds` (PACE-1). Measured: median beat length on the references is 1 to 3 s, except one template-style release video at 8 s.

## Palette and type

- One accent per video. Neutral ground: white or light gray, or near black with an accent glow. Soft sky or sunset gradients fit a teaser.
- Modern grotesk sans for headlines and UI. One character serif is allowed as a brand signature. Two families at most (TYPE-1).
- Strong weight for the headline; the second half of a line may sit in the muted ink.
- Logo at the start or the end, never as a watermark.

## Audio

- Measured: 7 of 9 references have audio, mean level -21.0 to -15.6 dB. The two silent ones are release videos for a muted feed.
- Music without lyrics plus a few UI SFX (click, whoosh, typing, pop) on beat changes and visible actions. One hit on the payoff. Music 6 to 10 dB under the SFX. *default*
- Cut on strong beats of the music when the track has them.
- Final deliveries use a track from a licensed music library, recorded in `audio/LICENSE.md` (library, track id or title, licence type or proof). AUD-4 (critical, `--final`).
- The bed from `scripts/make-audio.sh` is a placeholder for drafts and spikes only. It carries the tag `comment=saas-promo-video:placeholder-bed`; AUD-4 also detects it by waveform correlation when the tag is gone. The synthesized SFX may ship.
- A silent delivery stays possible when the user decides it: `audio: "mute"` plus `audioReason`. AUD-4 is then N/A.
- Silent delivery is a decision: `audio: "mute"` plus `audioReason`.

## Close

- 2 to 3 s: logo, name and one line. The CTA is one thing: a date, "available now", a URL or a question.
- Perform the mark (spring, fill, or the previous world's anchor object turning into it). Center the lockup.

## Anti-patterns

Observed in a failed first attempt at a 40 s launch video. Each row names the check that now catches it.

| Failure | What it looked like | Rule | Check |
| --- | --- | --- | --- |
| Text walls | 35-word cards and a banner over dense full screenshots | Headline 2 to 5 words; one component readable | TXT-1, TXT-4, DENSE-1 |
| Flat captures | Full real screens, no depth | Rebuilt component, layers, shadow | DEPTH-1 |
| Linear zooms | Constant-speed zoom | Eased push to one component | MOT-1 |
| Dry cuts and plain dissolves | Scene changes with nothing carried over | Anchored transitions | CUT-0, CUT-1, CUT-2 |
| Error state on screen | "Offline" and "service unavailable" in a footer | Rebuilt UI has no error states | DATA-1 |
| Raw test data | Test records visible | Clean fake data | DATA-1, DATA-2 |
| No sound | Silent video, no decision | Music + SFX, or explicit mute | AUD-0, AUD-1 |
| No real-speed review | Shipped from stills | Review every transition strip; human real-speed pass | REV-1 |
| No reference, no spikes | Built from a feature spec | Measured references, 3 directions, spikes | Steps 2 and 4 |
| Diffuse message | Many features in one video | One message per video | MSG-1 |
