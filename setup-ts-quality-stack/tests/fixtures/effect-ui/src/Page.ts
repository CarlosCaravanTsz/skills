import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { ToastProvider } from "effect/ui/kit"

const PageMessage = UiSchema.TaggedEnum({ ClickedExport: {} })

export const Page = Html.component({
  name: "Page",
  model: Schema.Null,
  message: PageMessage,
}).make({
  init: () => null,
  update: {
    ClickedExport: ($) =>
      // Official idiom: kit providers receive literal _tag messages.
      $.send(ToastProvider, {
        _tag: "RequestedAdd",
        toast: { id: "export", title: "Exporting", type: "loading" },
      }),
  },
  view: (h) => h.button.on("click", PageMessage.ClickedExport()).children("Export"),
})
