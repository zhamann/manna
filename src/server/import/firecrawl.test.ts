import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http"
import type { AddressInfo } from "node:net"

import { importRecipe } from "."
import { PAGE_SIZE_LIMIT } from "./fetch-page"
import { firecrawlFromEnv } from "./firecrawl"

const recipePage = `<html><head><script type="application/ld+json">${JSON.stringify(
  { "@type": "Recipe", name: "Toast", recipeIngredient: ["1 slice bread"] }
)}</script></head></html>`

const scraped = (data: object) => ({
  json: {
    success: true,
    data: { rawHtml: recipePage, metadata: { statusCode: 200 }, ...data },
  },
})

let site: Server
let siteBase: string

let firecrawl: Server
let firecrawlBase: string
let reply: () => { status?: number; json: unknown }
let requests: { headers: IncomingMessage["headers"]; body: unknown }[]

const allowLocal = { isAllowed: () => true }

async function listen(server: Server) {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

async function answerAsFirecrawl(
  request: IncomingMessage,
  response: ServerResponse
) {
  const chunks: Buffer[] = []
  for await (const chunk of request) chunks.push(chunk as Buffer)
  requests.push({
    headers: request.headers,
    body: JSON.parse(Buffer.concat(chunks).toString()),
  })
  const { status = 200, json } = reply()
  response.statusCode = status
  response.setHeader("content-type", "application/json")
  response.end(JSON.stringify(json))
}

beforeAll(async () => {
  site = createServer((request, response) => {
    if (request.url === "/forbidden") {
      response.statusCode = 403
      return response.end("no bots")
    }
    if (request.url === "/script-only") {
      response.setHeader("content-type", "text/html")
      return response.end("<html><body><div id=app></div></body></html>")
    }
    if (request.url === "/image") {
      response.setHeader("content-type", "image/png")
      return response.end("png")
    }
    response.statusCode = 404
    response.end()
  })
  siteBase = await listen(site)

  firecrawl = createServer((request, response) => {
    void answerAsFirecrawl(request, response)
  })
  firecrawlBase = await listen(firecrawl)
})

beforeEach(() => {
  requests = []
  reply = () => scraped({})
})

afterAll(() => {
  for (const server of [site, firecrawl]) {
    server.closeAllConnections()
    server.close()
  }
})

describe("importRecipe with Firecrawl", () => {
  it("asks Firecrawl for the page when the site turns Manna away", async () => {
    const recipe = await importRecipe(`${siteBase}/forbidden`, {
      ...allowLocal,
      firecrawl: { apiUrl: firecrawlBase, apiKey: "secret" },
    })
    expect(recipe).toMatchObject({
      title: "Toast",
      sourceUrl: `${siteBase}/forbidden`,
    })
    expect(requests).toHaveLength(1)
    expect(requests[0]?.headers.authorization).toBe("Bearer secret")
    expect(requests[0]?.body).toMatchObject({
      url: `${siteBase}/forbidden`,
      formats: ["rawHtml"],
    })
  })

  it("asks Firecrawl when the page only has its recipe after scripts run", async () => {
    const recipe = await importRecipe(`${siteBase}/script-only`, {
      ...allowLocal,
      firecrawl: { apiUrl: `${firecrawlBase}/` },
    })
    expect(recipe.title).toBe("Toast")
    expect(requests[0]?.headers.authorization).toBeUndefined()
  })

  it.each<[string, { status?: number; json: unknown }]>([
    ["with an error", { status: 500, json: { success: false } }],
    ["with a page without a recipe", scraped({ rawHtml: "<html></html>" })],
    ["without the page", scraped({ rawHtml: undefined })],
    ["that the site blocked it", scraped({ blocked: true })],
    ["that the site refused it", scraped({ metadata: { statusCode: 403 } })],
    ["that the page is missing", scraped({ metadata: { statusCode: 404 } })],
    [
      "with a page that is too big",
      scraped({ rawHtml: recipePage + "x".repeat(PAGE_SIZE_LIMIT) }),
    ],
  ])(
    "reports Manna's own error when Firecrawl answers %s",
    async (_, answer) => {
      reply = () => answer
      await expect(
        importRecipe(`${siteBase}/forbidden`, {
          ...allowLocal,
          firecrawl: { apiUrl: firecrawlBase },
        })
      ).rejects.toMatchObject({ reason: "refused" })
    }
  )

  it("reports Manna's own error when Firecrawl can't be reached", async () => {
    await expect(
      importRecipe(`${siteBase}/forbidden`, {
        ...allowLocal,
        firecrawl: { apiUrl: "http://127.0.0.1:1" },
      })
    ).rejects.toMatchObject({ reason: "refused" })
  })

  it("doesn't ask Firecrawl about failures a browser wouldn't fix", async () => {
    const options = { firecrawl: { apiUrl: firecrawlBase } }
    await expect(
      importRecipe(`${siteBase}/forbidden`, options)
    ).rejects.toMatchObject({ reason: "blocked-address" })
    await expect(
      importRecipe(`${siteBase}/image`, { ...allowLocal, ...options })
    ).rejects.toMatchObject({ reason: "not-a-page" })
    expect(requests).toHaveLength(0)
  })
})

describe("firecrawlFromEnv", () => {
  it("reads FIRECRAWL_API_URL and FIRECRAWL_API_KEY", () => {
    expect(firecrawlFromEnv({})).toBeUndefined()
    expect(firecrawlFromEnv({ FIRECRAWL_API_URL: " " })).toBeUndefined()
    expect(
      firecrawlFromEnv({ FIRECRAWL_API_URL: "http://firecrawl:3002" })
    ).toEqual({ apiUrl: "http://firecrawl:3002" })
    expect(
      firecrawlFromEnv({
        FIRECRAWL_API_URL: "https://api.firecrawl.dev",
        FIRECRAWL_API_KEY: "fc-123",
      })
    ).toEqual({ apiUrl: "https://api.firecrawl.dev", apiKey: "fc-123" })
  })
})
