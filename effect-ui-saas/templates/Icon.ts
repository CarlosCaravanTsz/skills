// Inline SVG icons for Effect UI views (24px grid, stroke = currentColor, aria-hidden).
// Path data follows Lucide (ISC). Add icons from one set only.
import type { Html } from "effect/ui/html"

const paths = {
  home: ["M3 10.5 12 3l9 7.5", "M5 9.5V21h14V9.5"],
  list: ["M4 7h16", "M4 12h16", "M4 17h10"],
  chart: ["M4 20V10", "M10 20V4", "M16 20v-7", "M22 20H2"],
  truck: ["M3 6h11v10H3z", "M14 10h4l3 3v3h-7", "M7 19a2 2 0 1 0 0-.01", "M17 19a2 2 0 1 0 0-.01"],
  gear: ["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M4 12h2", "M18 12h2", "M12 4v2", "M12 18v2"],
  search: ["m21 21-4.34-4.34", "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z"],
  more: ["M5 12h.01", "M12 12h.01", "M19 12h.01"],
  menu: ["M4 6h16", "M4 12h16", "M4 18h16"],
  close: ["M18 6 6 18", "m6 6 12 12"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"],
  bell: ["M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9", "M10.3 21a1.9 1.9 0 0 0 3.4 0"],
  up: ["m6 15 6-6 6 6"],
  down: ["m6 9 6 6 6-6"]
} as const

export type IconName = keyof typeof paths

export const Icon = <M>(h: Html.H<M>, name: IconName) =>
  h.el("svg")
    .attrs({
      "aria-hidden": "true",
      class: "icon",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.75",
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    })
    .children(paths[name].map((d) => h.el("path").attrs({ d })))
