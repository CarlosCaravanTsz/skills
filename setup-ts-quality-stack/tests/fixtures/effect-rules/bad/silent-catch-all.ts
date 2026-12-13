import { Effect } from "effect"

declare const job: Effect.Effect<void, "Boom">

export const swallowed = job.pipe(Effect.catch(() => Effect.void))
