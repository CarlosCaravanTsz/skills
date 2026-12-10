# Inspiration and measured references

The defaults in this skill were distilled from 9 public promo videos posted on X in November and December 2026. This file cites them as inspiration only. No video, frame, audio or other asset from them is part of this skill; analyze your own reference files with `scripts/analyze-reference.mjs`.

## Sources

| Creator | Video | What it shows best |
| --- | --- | --- |
| jullerino (T3 Code team) | T3 Code Mobile 2.5, x.com/jullerino/status/2129346016906465749 | Repeatable release template: numbered kicker, two-tone headline, chips, one focus per scene; silent |
| jullerino | T3 Code 0.1.14 handoff, x.com/jullerino/status/2129312986062094424 | Push to one component, glowing focus ring, dimmed rest, one numbered line per step; silent |
| Deepusleepy | Nyx Plus, x.com/Deepusleepy/status/2123996451747541257 | 9 s, one idea, camera move as the transition |
| Deepusleepy | Nyx skin showcase, x.com/Deepusleepy/status/2121884604760265107 | Near-zero copy, material reveal effect, UI as the content |
| Deepusleepy | T3 Tots, x.com/Deepusleepy/status/2114928745647895003 | Best narrative: 2 to 4 word headlines with one accent word, rebuilt UI in layered depth, logo close |
| mzkmnk_lab | Mokka / Iris Bot, x.com/mzkmnk_lab/status/2124819833217040441 | Vertical 9:16, rebuilt phone UI, "ask here, it happens there" flow |
| Deepusleepy | Title-first thread rows, x.com/Deepusleepy/status/2119541266228859001 | Native 4:5 feed format, one UI change, question as CTA |
| trysunflower | "Tomorrow." teaser, x.com/trysunflower/status/2130758259313389797 | Teaser arc (time invested, wait, date), light and color as transitions, serif brand type, one impact hit |
| Grok Bot | Pages, x.com/bot/status/2130059351486570836 | One component, one interaction, one result per beat; cursor and comment anchors |

Process notes the creators published: one asked the agent for many style ideas, built short spikes, picked one and iterated, and said the story and a visual the agent can execute matter most. None of the 9 published its render tool, prompts or music sources.

## Measured with analyze-reference.mjs

Files were the X downloads (recompressed). Legible words count OCR words with a box at least 2.4% of the frame height, so UI text counts too.

| Video | Format | Hard cuts | Beats (median s) | Legible words per frame (median / p90) | Audio mean |
| --- | --- | --- | --- | --- | --- |
| T3 Code Mobile 2.5 | 1920x1080 30 fps 31.0 s | 0 | 5 (8) | 20 / 28 | none |
| T3 Code 0.1.14 | 1920x1080 30 fps 25.0 s | 0 | 10 (3) | 16 / 27 | none |
| Nyx Plus | 1920x1080 60 fps 9.4 s | 0 | 8 (1) | 6 / 12 | -17.1 dB |
| Nyx showcase | 1920x1080 60 fps 25.6 s | 0 | 12 (1) | 1 / 7 | -17.0 dB |
| T3 Tots | 1920x1080 60 fps 38.1 s | 0 | 22 (1.5) | 2 / 7 | -15.7 dB |
| Mokka / Iris Bot | 1080x1920 60 fps 24.0 s | 3 | 10 (2) | 40 / 53 | -21.0 dB |
| Thread rows | 1080x1350 60 fps 14.7 s | 0 | 4 (3) | 54 / 66 | -16.3 dB |
| Sunflower teaser | 1920x1080 30 fps 16.3 s | 1 | 10 (1.5) | 5 / 31 | -15.6 dB |
| Pages | 1920x1080 30 fps 48.5 s | 0 | 25 (2) | 7 / 28 | -16.9 dB |

What the numbers support: continuous transitions (7 of 9 with zero hard cuts), a change every 1 to 3 s, audio near -16 dB mean. What they contradict: a hard 12-word frame limit when UI text counts; UI-heavy references reach p90 of 27 to 66. The limit stays at 12 (critical, locked) because text walls were the main failure of the anti-pattern case: reduce the visible UI instead of raising it.
