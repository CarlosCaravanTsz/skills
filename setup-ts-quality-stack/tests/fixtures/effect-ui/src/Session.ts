import { Context, Effect, Layer, Ref } from "effect"

export class Session extends Context.Service<
  Session,
  {
    readonly user: Ref.Ref<string | null>
  }
>()("app/Session") {
  static readonly layer = Layer.effect(
    Session,
    Effect.map(Ref.make<string | null>("ada"), (user) => Session.of({ user })),
  )
}
