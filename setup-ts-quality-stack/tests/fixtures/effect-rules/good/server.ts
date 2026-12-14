import { Config, Context, Data, Effect, Layer, type Queue, Schedule, Stream } from "effect"

class Unavailable extends Data.TaggedError("Unavailable")<{ readonly cause?: unknown }> {}
declare const fetchData: Effect.Effect<string, "Boom">

// Retries stop after three attempts.
export const withRetry = fetchData.pipe(
  Effect.retry(Schedule.spaced("1 second").pipe(Schedule.upTo({ times: 3 }))),
)

// The original error is kept as `cause`.
export const narrowed = fetchData.pipe(Effect.mapError((cause) => new Unavailable({ cause })))

// Failures stay in the typed channel.
export const failing = Effect.gen(function* () {
  yield* Effect.log("start")
  return yield* new Unavailable({ cause: "down" })
})

// Recovery records the failure before it is erased.
export const recovered = fetchData.pipe(
  Effect.tapError(Effect.logError),
  Effect.catch(() => Effect.succeed("fallback")),
)

export class Mailer extends Context.Service<Mailer, { readonly send: Effect.Effect<void> }>()(
  "app/Mailer",
) {
  static readonly layer = Layer.succeed(Mailer, Mailer.of({ send: Effect.log("sent") }))
}

export const notify = Effect.gen(function* () {
  const mailer = yield* Mailer
  yield* mailer.send
})

export const fanOut = (ids: ReadonlyArray<string>) =>
  Effect.forEach(ids, (id) => Effect.log(id), { concurrency: 4 })

declare const events: Queue.Dequeue<number>

export const firstTen = Stream.runCollect(Stream.take(Stream.fromQueue(events), 10))

export const apiToken = Config.Redacted("API_TOKEN")
