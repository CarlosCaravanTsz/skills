import { Effect, type Queue, Stream } from "effect"

declare const events: Queue.Dequeue<number>

export const everything = Effect.gen(function* () {
  return yield* Stream.runCollect(Stream.fromQueue(events))
})
