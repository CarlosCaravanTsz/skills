import { execFileSync } from "node:child_process"

import { expect, it } from "vitest"

it("splits 100 cents across three equal weights over HTTP", () => {
  const result = execFileSync(
    "bun",
    [
      "-e",
      `
        import { handle } from "./src/app.ts"

        const server = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: handle })
        try {
          const response = await fetch(new URL("/allocate", server.url), {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: process.argv[1],
          })
          process.stdout.write(JSON.stringify({ status: response.status, body: await response.json() }))
        } finally {
          await server.stop(true)
        }
      `,
      JSON.stringify({ totalCents: 100, weights: [1, 1, 1] }),
    ],
    { encoding: "utf8", timeout: 5_000 },
  )

  expect(JSON.parse(result)).toEqual({ status: 200, body: { parts: [34, 33, 33] } })
})
