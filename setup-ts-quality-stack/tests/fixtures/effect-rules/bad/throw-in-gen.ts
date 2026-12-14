import { Effect } from "effect"

export const program = Effect.gen(function* () {
  yield* Effect.log("start")
  throw new Error("boom")
})
