import { Context, Effect } from "effect"

declare const connect: Effect.Effect<string, "ConnectFailed">

export class Db extends Context.Service<Db, { readonly name: string }>()("app/Db", {
  make: Effect.gen(function* () {
    const name = yield* connect.pipe(Effect.orDie)
    return { name }
  }),
}) {}
