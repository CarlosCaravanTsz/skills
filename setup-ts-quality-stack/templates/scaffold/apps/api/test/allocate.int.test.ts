import { spawn } from "node:child_process"
import { once } from "node:events"
import { createServer } from "node:net"
import { createInterface } from "node:readline"

import { expect, it } from "vitest"

async function availablePort() {
  const listener = createServer().listen(0, "127.0.0.1")
  await once(listener, "listening")
  const address = listener.address()
  const closed = once(listener, "close")
  listener.close()
  await closed
  if (!address || typeof address === "string") throw new Error("Expected a loopback port")
  return address.port
}

it("splits 100 cents across three equal weights through the running API", async () => {
  const port = await availablePort()
  const api = spawn("bun", ["run", "start"], {
    env: { ...process.env, API_TOKEN: "local-fixture", PORT: String(port) },
    stdio: ["ignore", "pipe", "inherit"],
  })
  const closed = new Promise<void>((resolve) => api.once("close", () => resolve()))
  const stdout = createInterface({ input: api.stdout })
  const deadline = setTimeout(() => stdout.close(), 5_000)

  try {
    await once(api, "spawn")
    let ready = false
    for await (const line of stdout) {
      if (line.includes("api listening")) {
        ready = true
        break
      }
    }
    expect(ready, "The API start command should report that it is listening").toBe(true)

    const response = await fetch(`http://127.0.0.1:${port}/allocate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ totalCents: 100, weights: [1, 1, 1] }),
      signal: AbortSignal.timeout(2_000),
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ parts: [34, 33, 33] })
  } finally {
    clearTimeout(deadline)
    stdout.close()
    api.kill()
    await closed
  }
}, 10_000)
