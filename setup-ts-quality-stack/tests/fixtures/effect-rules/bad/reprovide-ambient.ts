import { Context, Effect } from "effect"

declare class Mailer extends Context.Service<Mailer, { readonly send: Effect.Effect<void> }>()(
  "app/Mailer",
) {}
declare const inner: Effect.Effect<void, never, Mailer>

export const program = Effect.gen(function* () {
  const mailer = yield* Mailer
  return yield* inner.pipe(Effect.provideService(Mailer, mailer))
})
