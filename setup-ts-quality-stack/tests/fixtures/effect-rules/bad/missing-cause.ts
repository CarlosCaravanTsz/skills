import { Data, Effect } from "effect"

class Unavailable extends Data.TaggedError("Unavailable")<{ readonly cause?: unknown }> {}
declare const fetchData: Effect.Effect<string, "Boom">

export const narrowed = fetchData.pipe(Effect.mapError(() => new Unavailable()))
