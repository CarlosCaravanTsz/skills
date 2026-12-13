import { Effect } from "effect"

class Conn {
  close() {}
}
const conn = new Conn()

export const resource = Effect.acquireRelease(Effect.succeed(conn), (c) =>
  Effect.sync(() => c.close()),
)
