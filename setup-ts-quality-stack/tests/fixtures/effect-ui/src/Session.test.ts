import { Effect, Ref } from "effect"
import { describe, expect, it } from "vitest"

import { Session } from "./Session.ts"

describe("Session", () => {
  it("starts signed in", async () => {
    const program = Effect.gen(function* () {
      const session = yield* Session
      return yield* Ref.get(session.user)
    }).pipe(Effect.provide(Session.layer))
    expect(await Effect.runPromise(program)).toBe("ada")
  })
})
