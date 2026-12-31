import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createServer, type Server, type ServerResponse } from "node:http"
import type { AddressInfo } from "node:net"
import { gzipSync } from "node:zlib"

import { importRecipe } from "."
import { fetchPage, isPublicAddress, PAGE_SIZE_LIMIT } from "./fetch-page"

describe("isPublicAddress", () => {
  it.each(["93.184.215.14", "8.8.8.8", "2606:4700::1111"])(
    "allows the public address %s",
    (address) => {
      expect(isPublicAddress(address)).toBe(true)
    }
  )

  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "192.168.1.10",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "::1",
    "::",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::ffff:a9fe:a9fe",
    "2002:c0a8:0101::1",
    "localhost",
  ])("refuses the non-public address %s", (address) => {
    expect(isPublicAddress(address)).toBe(false)
  })
})

const recipePage = `<html><head><script type="application/ld+json">${JSON.stringify(
  { "@type": "Recipe", name: "Toast", recipeIngredient: ["1 slice bread"] }
)}</script></head></html>`

let server: Server
let base: string
const allowLocal = { isAllowed: () => true }

const html = { "content-type": "text/html" }
const routes = new Map<string | undefined, (response: ServerResponse) => void>([
  ["/recipe", (response) => response.writeHead(200, html).end(recipePage)],
  [
    "/gzip",
    (response) =>
      response
        .writeHead(200, { ...html, "content-encoding": "gzip" })
        .end(gzipSync(recipePage)),
  ],
  [
    "/gzip-cut-off",
    (response) =>
      response
        .writeHead(200, { ...html, "content-encoding": "gzip" })
        .write(gzipSync(recipePage).subarray(0, 50)),
  ],
  [
    "/redirect",
    (response) => response.writeHead(302, { location: "/recipe" }).end(),
  ],
  ["/loop", (response) => response.writeHead(301, { location: "/loop" }).end()],
  ["/plain", (response) => response.writeHead(200, html).end("Just a page")],
  [
    "/image",
    (response) =>
      response.writeHead(200, { "content-type": "image/png" }).end("png"),
  ],
  [
    "/huge",
    (response) =>
      response.writeHead(200, html).end("x".repeat(PAGE_SIZE_LIMIT + 1)),
  ],
  ["/forbidden", (response) => response.writeHead(403).end("no bots")],
  ["/slow", () => undefined],
])

beforeAll(async () => {
  server = createServer((request, response) => {
    const answer = routes.get(request.url)
    if (answer) answer(response)
    else response.writeHead(404).end("missing")
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

afterAll(() => {
  server.closeAllConnections()
  server.close()
})

describe("fetchPage", () => {
  it("refuses private addresses by default, in the URL or through DNS", async () => {
    await expect(fetchPage(`${base}/recipe`)).rejects.toMatchObject({
      reason: "blocked-address",
    })
    const port = new URL(base).port
    await expect(
      fetchPage(`http://localhost:${port}/recipe`)
    ).rejects.toMatchObject({ reason: "blocked-address" })
    await expect(fetchPage("http://[::1]/")).rejects.toMatchObject({
      reason: "blocked-address",
    })
  })

  it("checks every redirect", async () => {
    const onlyFirstHop = {
      isAllowed: (() => {
        let calls = 0
        return () => calls++ === 0
      })(),
    }
    await expect(
      fetchPage(`${base}/redirect`, onlyFirstHop)
    ).rejects.toMatchObject({ reason: "blocked-address" })
  })

  it("follows redirects and decompresses pages", async () => {
    expect(await fetchPage(`${base}/redirect`, allowLocal)).toBe(recipePage)
    expect(await fetchPage(`${base}/gzip`, allowLocal)).toBe(recipePage)
  })

  it("gives up on redirect loops, errors, and timeouts", async () => {
    await expect(fetchPage(`${base}/loop`, allowLocal)).rejects.toMatchObject({
      reason: "unreachable",
    })
    await expect(
      fetchPage(`${base}/missing`, allowLocal)
    ).rejects.toMatchObject({ reason: "unreachable" })
    await expect(
      fetchPage(`${base}/slow`, { ...allowLocal, timeoutMs: 100 })
    ).rejects.toMatchObject({ reason: "unreachable" })
  })

  it("gives up on a compressed page that never finishes", async () => {
    await expect(
      fetchPage(`${base}/gzip-cut-off`, { ...allowLocal, timeoutMs: 100 })
    ).rejects.toMatchObject({ reason: "unreachable" })
  })

  it("reports a site that turns the request away", async () => {
    await expect(
      fetchPage(`${base}/forbidden`, allowLocal)
    ).rejects.toMatchObject({ reason: "refused" })
  })

  it("refuses files that aren't pages and pages that are too big", async () => {
    await expect(fetchPage(`${base}/image`, allowLocal)).rejects.toMatchObject({
      reason: "not-a-page",
    })
    await expect(fetchPage(`${base}/huge`, allowLocal)).rejects.toMatchObject({
      reason: "too-large",
    })
  })
})

describe("importRecipe", () => {
  it("reads the recipe from a page", async () => {
    const recipe = await importRecipe(`${base}/recipe`, allowLocal)
    expect(recipe).toMatchObject({
      title: "Toast",
      ingredients: ["1 slice bread"],
      sourceUrl: `${base}/recipe`,
    })
  })

  it("reports a page without a recipe", async () => {
    await expect(
      importRecipe(`${base}/plain`, allowLocal)
    ).rejects.toMatchObject({ reason: "no-recipe" })
  })
})
