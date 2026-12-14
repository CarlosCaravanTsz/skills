import { Effect, Layer } from "effect"
import { BrowserHost } from "effect/ui/html"

import { Root } from "./Root.ts"

Layer.launch(BrowserHost.mount(Root, {}, document.getElementById("root")!)).pipe(Effect.runFork)
