import { Buffer } from "node:buffer"

import { z } from "astro/zod"
import { FIRECRAWL_API_KEY, FIRECRAWL_API_URL } from "astro:env/server"

import { PAGE_SIZE_LIMIT } from "./fetch-page"
import { expectOk, readLimited } from "./response"

export interface FirecrawlConfig {
  apiUrl: string
  apiKey?: string | undefined
}

const TIMEOUT_MS = 45_000

const scrapeResponse = z.object({
  data: z.object({
    rawHtml: z
      .string()
      .refine((html) => Buffer.byteLength(html) <= PAGE_SIZE_LIMIT),
    blocked: z
      .unknown()
      .refine((blocked) => blocked !== true)
      .optional(),
    metadata: z.object({ statusCode: z.unknown() }).partial().optional(),
  }),
})

interface FirecrawlEnv {
  FIRECRAWL_API_URL?: string | undefined
  FIRECRAWL_API_KEY?: string | undefined
}

export function firecrawlFromEnv(
  env: FirecrawlEnv = { FIRECRAWL_API_URL, FIRECRAWL_API_KEY }
): FirecrawlConfig | undefined {
  const apiUrl = env.FIRECRAWL_API_URL?.trim()
  return apiUrl ? { apiUrl, apiKey: env.FIRECRAWL_API_KEY?.trim() } : undefined
}

export async function fetchRenderedPage(
  url: string,
  { apiUrl, apiKey }: FirecrawlConfig
): Promise<string> {
  const response = await fetch(`${apiUrl.replace(/\/$/, "")}/v2/scrape`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(apiKey && { authorization: `Bearer ${apiKey}` }),
    },
    body: JSON.stringify({
      url,
      formats: ["rawHtml"],
      onlyMainContent: false,
      timeout: TIMEOUT_MS - 5_000,
    }),
    redirect: "error",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  expectOk(response.status)
  const body = await readLimited(
    response.body ?? new ReadableStream(),
    2 * PAGE_SIZE_LIMIT + 64 * 1024
  )
  const { data } = scrapeResponse.parse(JSON.parse(body.toString()))
  const status = data.metadata?.statusCode
  if (typeof status === "number") expectOk(status)
  return data.rawHtml
}
