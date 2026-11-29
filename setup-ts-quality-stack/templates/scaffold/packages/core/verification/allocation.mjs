import { stdout } from "node:process"

import { Schema } from "effect"

import { allocate, Allocation } from "@org/core"

const maxTotalCents = 100
const maxWeight = 4
const maxWeights = 4
const decode = Schema.decodeUnknownSync(Allocation)

function* weightVectors(remaining, prefix = []) {
  if (remaining === 0) {
    yield prefix
    return
  }

  for (let weight = 0; weight <= maxWeight; weight++) {
    yield* weightVectors(remaining - 1, [...prefix, weight])
  }
}

let checked = 0
for (let length = 1; length <= maxWeights; length++) {
  for (const weights of weightVectors(length)) {
    for (let totalCents = 0; totalCents <= maxTotalCents; totalCents++) {
      const parts = allocate(decode({ totalCents, weights }))
      const sum = parts.reduce((total, part) => total + part, 0)
      if (
        parts.length !== weights.length ||
        !Array.from(parts).every((part) => Number.isInteger(part) && part >= 0) ||
        sum !== totalCents
      ) {
        throw new Error(
          `ALLOC-001: totalCents=${totalCents} weights=${JSON.stringify(weights)} parts=${JSON.stringify(parts)} sum=${sum}`,
        )
      }
      checked++
    }
  }
}

stdout.write(`ALLOC-001: checked all ${checked} allocations.\n`)
