import { Effect } from "effect"

declare const ids: ReadonlyArray<string>

export const all = Effect.forEach(ids, (id) => Effect.log(id), { concurrency: "unbounded" })
