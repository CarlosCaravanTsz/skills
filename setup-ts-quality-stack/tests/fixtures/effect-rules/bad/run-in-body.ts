import { Effect } from "effect"

declare const job: Effect.Effect<void>

export const go = () => Effect.runPromise(job)
