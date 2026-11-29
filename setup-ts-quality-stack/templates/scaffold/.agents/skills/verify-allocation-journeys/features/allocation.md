# Allocate an amount across equal weights

## Sub-features

The Next.js page displays a 100-cent allocation to three equal weights. The API accepts this
allocation as a JSON request and returns the ordered parts.

## How to get to it (user POV)

Open the home page at `/`, or send a POST to `/allocate` with `{"totalCents":100,"weights":[1,1,1]}`.

## Driving it with Playwright and HTTP

Follow the [web recipe](../../../../README.md#web-allocation) and assert
`100 cents in three parts: 34 / 33 / 33`. Follow the [HTTP recipe](../../../../README.md#http-allocation)
and assert HTTP 200 and JSON `{"parts":[34,33,33]}`.

## Gotchas

The home page has a fixed fixture. The API accepts inputs and can run without browser tooling.
Both call the same core package, so a change to allocation can affect both.
