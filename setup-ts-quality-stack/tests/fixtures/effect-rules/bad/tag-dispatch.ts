import { Data, Effect } from "effect"

class NotFound extends Data.TaggedError("NotFound")<{}> {}
class Timeout extends Data.TaggedError("Timeout")<{}> {}
declare const program: Effect.Effect<string, NotFound | Timeout>

export const recovered = program.pipe(
  Effect.catch((error) => {
    switch (error._tag) {
      case "NotFound":
        return Effect.succeed("guest")
      default:
        return Effect.fail(error)
    }
  }),
)
