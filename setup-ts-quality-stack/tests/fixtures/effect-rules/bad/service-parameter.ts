import { Context, Effect, Layer } from "effect"

declare class Mailer extends Context.Service<Mailer, { readonly send: Effect.Effect<void> }>()(
  "app/Mailer",
) {}

export const withContext = (context: Context.Context<Mailer>) => Effect.succeed(context)
export const withLayer = (layer: Layer.Layer<Mailer>) => layer
