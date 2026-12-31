import { Failure, type FailureReason } from "@/server/failure"

import { fetchPage, type FetchPageOptions } from "./fetch-page"
import {
  fetchRenderedPage,
  firecrawlFromEnv,
  type FirecrawlConfig,
} from "./firecrawl"
import { parseRecipe, type ImportedRecipe } from "./parse-recipe"

export type { ImportedRecipe } from "./parse-recipe"

export interface ImportOptions extends FetchPageOptions {
  firecrawl?: FirecrawlConfig | null
}

const retryable = new Set<FailureReason>([
  "refused",
  "unreachable",
  "no-recipe",
])

export async function importRecipe(
  url: string,
  { firecrawl = firecrawlFromEnv(), ...options }: ImportOptions = {}
): Promise<ImportedRecipe> {
  try {
    return readRecipe(await fetchPage(url, options), url)
  } catch (error) {
    if (
      !firecrawl ||
      !(error instanceof Failure) ||
      !retryable.has(error.reason)
    ) {
      throw error
    }
    try {
      return readRecipe(await fetchRenderedPage(url, firecrawl), url)
    } catch {
      throw error
    }
  }
}

function readRecipe(html: string, url: string): ImportedRecipe {
  const recipe = parseRecipe(html, url)
  if (!recipe) throw new Failure("no-recipe")
  return recipe
}
