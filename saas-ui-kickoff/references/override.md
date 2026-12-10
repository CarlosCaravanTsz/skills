# Override from a user-supplied design system

For a design system the user brings (Aura export, brand book, Figma variables, an existing DESIGN.md).

| Rule | Why |
| --- | --- |
| Read values only (colors, fonts, sizes, radii, spacing, motion) | Values are facts; prose, images and layouts are the author's content |
| Never copy the source's text, images, font files or HTML into the repo or into this skill | Licence: many paid systems (e.g. Aura) forbid redistribution |
| Fonts: use the family name; load it from its own licensed source | Font files have their own licences |
| Write prose sections in your own words | Same |

## Steps

1. Copy the template: `cp <this skill>/templates/DESIGN.saas-premium.md DESIGN.md`.
2. Replace token values with the user's. Keep the token names (the theme script reads them). Add tokens, never rename the required ones: `primary on-primary accent background surface surface-muted on-surface on-surface-muted border` (+ `dark-*`).
3. If the source is a Google-format DESIGN.md already: keep it, then add any missing required token names and flatten nested color groups.
4. Under `## Overview` add: `Tokens from <source name>, supplied by the user on <YYYY-MM-DD>; values only.`
5. Rewrite Overview, Do's and Don'ts in your own words to match the new values.
6. Return to SKILL.md step 2.
