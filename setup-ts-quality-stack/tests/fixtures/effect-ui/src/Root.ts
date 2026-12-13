import { Schema } from "effect"
import { Html } from "effect/ui/html"
import { ToastProvider } from "effect/ui/kit"

import { Page } from "./Page.ts"

export const Root = Html.component({
  name: "Root",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) =>
    ToastProvider(h, {
      props: { limit: 3, swipeDirections: ["right"] },
      view: () => h.div(Page(h, {})),
    }),
})
