// Root component: ToastProvider wraps the app body. Mount it from main.ts:
//   Layer.launch(BrowserHost.mount(Root, {}, document.getElementById("root")!)).pipe(Effect.runFork)
// Replace `Page` with your page component; it must render inside the provider closure
// so its update can `$.send(ToastProvider, { _tag: "RequestedAdd", toast: { id, title, type } })`.
import { Schema } from "effect"
import { Html } from "effect/ui/html"
import { ToastProvider } from "effect/ui/kit"
import { Page } from "./Page.ts"
import { ToastList } from "./Shell.ts"

export const Root = Html.component({
  name: "Root",
  model: Schema.Null,
  message: Schema.Never
}).make({
  init: () => null,
  update: ($) => $.model,
  view: (h) =>
    ToastProvider(h, {
      props: { limit: 3, swipeDirections: ["right"] },
      view: (toastProvider) => h.div(Page(h, {}), ToastList(h, toastProvider))
    })
})
