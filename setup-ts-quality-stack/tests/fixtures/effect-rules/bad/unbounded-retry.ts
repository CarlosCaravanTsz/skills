import { Effect, Schedule } from "effect"

declare const fetchData: Effect.Effect<string, "Unavailable">

export const unbounded = Effect.retry(fetchData, Schedule.spaced("1 second"))
