import { Effect } from "effect"

export const program = Effect.gen(function* () {
  yield* Effect.log("start")
  return Effect.runSync(Effect.succeed(1))
})
