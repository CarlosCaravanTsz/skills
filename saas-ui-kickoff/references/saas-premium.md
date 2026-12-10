# saas-premium preset: evidence

Values measured from the public home pages of 8 products on 2026-12-07 (America/Mexico_City) with `scripts/measure-site.mjs` (Playwright 1.65.2, Chromium, 1440×900, computed styles). Sites change; re-measure before relying on a specific number. Brand names are listed as sources only; no brand assets are included.

Sources: linear.app, attio.com, resend.com, mercury.com, railway.com, vercel.com, superhuman.com, granola.ai.

## Measured

| Signal | Linear | Attio | Resend | Mercury | Railway | Vercel | Superhuman | Granola |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Theme of home page | dark | light | dark | dark | dark | light | light | light |
| Page bg | #08090A | #FFFFFF | #000000 | #171721 | #13111C | #FAFAFA | #F7F5F2 | #FFFFFF |
| Body text | #F7F8F8 | #1C1D1F | #F0F0F0 | #EDEDF3 | #F7F7F8 | #171717 | #292827 | #292929 |
| Muted text | #8A8F98 | #6F7988 | #A1A4A5 | #C3C3CC | white 65% | #4D4D4D | ink 65% | #72726E |
| Sans family | Inter Variable | Inter / Inter Display | Inter | Arcadia | Inter | Geist | Super Sans VF | Melange |
| Mono family | Berkeley Mono | JetBrains Mono | Commit Mono | – | JetBrains Mono | – | – | – |
| Button/nav type | 13px/19.5 400–510 | 14px/20 500 | 14px/20 500 | 14px 420 | 14px/20 500 | 14px/20 400 | 16px/24 360 | 14px 400–500 |
| Body type | 15px/24, −0.011em | – | 18px/27 | 12px/16.8 | 14px/20, 20px/28 | 14px/20 | 14px/16.8 | – |
| H3 / section | 20px/26.6 590 | 24px/27.6 500 | – | – | – | – | 26px/33.8 | – |
| Hairline border | white 8% | #E6E7EA, black 5% | rgba(214,235,253,.19) | rgba(175,178,206,.36) | white 10–25% | – | white 20% | black 10% |
| Top radius (mode) | 9999 / 8px | 8px | 8px | 4px | 8px | 6px | 8px | pill / 8px |
| Card radius | 12px | 9px | 16px | 32–40px | 16px | – | 12px | 64px (marketing) |
| Gap modes | 8, 6, 4 | 6, 4, 8 | 16, 6, 4 | 12, 24 | 8, 12 | 12, 4 | 4, 8, 16 | 4, 8, 12 |
| Hover duration | 100–160ms | 200–320ms | 150–200ms | 150–300ms | 150ms | 150ms | 200ms | 150–200ms |
| Easing | cubic-bezier(0.25,…) | mixed | cubic-bezier(0.4,0,0.2,1) | cubic-bezier(0.4,…) | cubic-bezier(0.4,0,0.2,1) | cubic-bezier(0.4,…) | ease / ease-in-out | cubic-bezier(0.4,…) |
| Shadows | inset 1px white 5% | ring 1px + 0 1px 2px | none | none | soft | none | inset ring 1px + 0 1px 2px | none |
| Accent seen | indigo (sparing) | blue (links) | #9281F7 | #5266EB | purple | none (ink) | #714CB6 | olive |

## Derived tokens (template values)

| Token | Value | Derivation |
| --- | --- | --- |
| sans | Inter | 4 of 8 use Inter; Geist and others are close neo-grotesques |
| mono | JetBrains Mono | most common mono (Attio, Railway); open licence |
| label-md / body-md | 14px / 1.43, 500 / 400 | 6 of 8 buttons and nav at 14px/20px, weight 500 |
| body-sm | 13px / 1.5 | Linear app chrome 13px |
| body-lg | 15px / 1.6, −0.01em | Linear body |
| headline-md / lg | 20px / 24px, 600 | Linear H3 20px, Attio H3 24px |
| primary | #171717 | Vercel and Linear primary buttons are ink, not color |
| accent | #5266EB | Mercury measured accent; 4.71:1 on white |
| background / surface / surface-muted | #FAFAFB / #FFFFFF / #F3F4F6 | Attio fills (lab → hex), Vercel bg #FAFAFA |
| on-surface | #1C1D1F | Attio body ink |
| on-surface-muted | #646A75 | Attio muted #6F7988, darkened to pass 4.5:1 on surface-muted |
| border | #E6E7EA | Attio hairline |
| dark-background / surface / surface-muted | #08090A / #101112 / #161718 | Linear fills |
| dark-on-surface / muted | #F7F8F8 / #8A8F98 | Linear ink (muted 5.5:1 on #161718) |
| rounded.md | 8px | mode across 6 of 8 |
| rounded.sm / lg | 6px / 12px | Vercel, Railway 6px; Linear, Superhuman 12px cards |
| spacing | 4px base | gap modes cluster at 4, 6, 8, 12, 16 |
| state-change | 150ms, cubic-bezier(0.4,0,0.2,1) | median hover; most common curve |
| surface-enter / exit | 200ms ease-out / 150ms | within the 150–250ms app range |
| elevation | flat + ring shadow on floating layers | Attio, Superhuman ring + 1px offset recipe |

Chosen, not measured: status colors (`error`, `success`, `warning`, plus `dark-accent` and the `dark-*` status versions, picked for ≥ 4.5:1 text contrast), control height 32px, sidebar width.
