import { Effect } from "effect"

declare const load: Effect.Effect<string>

export const op = Effect.fn("op")(function* () {
  const cached = yield* Effect.cached(load)
  return yield* cached
})
