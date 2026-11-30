import { ImportError, type ImportErrorCode } from "./errors"
import { fetchPage, type FetchPageOptions } from "./fetch-page"
import {
  fetchRenderedPage,
  firecrawlFromEnv,
  type FirecrawlConfig,
} from "./firecrawl"
import { parseRecipe, type ImportedRecipe } from "./parse-recipe"

export { ImportError, type ImportErrorCode } from "./errors"
export type { ImportedRecipe } from "./parse-recipe"

export interface ImportOptions extends FetchPageOptions {
  firecrawl?: FirecrawlConfig | null
}

const retryable = new Set<ImportErrorCode>([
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
      !(error instanceof ImportError) ||
      !retryable.has(error.code)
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
  if (!recipe) throw new ImportError("no-recipe")
  return recipe
}
