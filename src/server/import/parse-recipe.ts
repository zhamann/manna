import { decodeHTMLStrict } from "entities"

import { splitLines } from "@/lib/lines"
import type { RecipeInput } from "@/server/library"
import { RECIPE_LIMITS } from "@/server/limits"

export type ImportedRecipe = Omit<RecipeInput, "sectionId" | "notes">

type Node = Record<string, unknown>

function isNode(value: unknown): value is Node {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

const jsonLdScript =
  /<script\b[^>]*\btype\s*=\s*["']?application\/ld\+json\b[^>]*>([\s\S]*?)<\/script\s*>/gi

export function parseRecipe(
  html: string,
  sourceUrl: string
): ImportedRecipe | undefined {
  for (const [, script = ""] of html.matchAll(jsonLdScript)) {
    const node = nodes(parseJson(script)).find(isRecipe)
    if (!node) continue

    const recipe: ImportedRecipe = {
      title: clip(text(node.name ?? node.headline), RECIPE_LIMITS.title),
      description: clip(text(node.description), RECIPE_LIMITS.description),
      servings: clip(servings(node.recipeYield), RECIPE_LIMITS.detail),
      prepTime: clip(duration(node.prepTime), RECIPE_LIMITS.detail),
      cookTime: clip(duration(node.cookTime), RECIPE_LIMITS.detail),
      sourceUrl,
      ingredients: lines(
        list(node.recipeIngredient ?? node.ingredients).map(text)
      ),
      steps: lines(instructions(node.recipeInstructions)),
    }
    if (recipe.title || recipe.ingredients.length || recipe.steps.length) {
      return recipe
    }
  }
  return undefined
}

function parseJson(script: string): unknown {
  const json = script.replace("<![CDATA[", "").replace("]]>", "")
  const start = json.search(/[[{]/)
  const end = Math.max(json.lastIndexOf("}"), json.lastIndexOf("]"))
  if (start < 0 || end < start) return undefined
  try {
    return JSON.parse(json.slice(start, end + 1))
  } catch {
    return undefined
  }
}

function* nodes(value: unknown, depth = 0): Generator<Node> {
  if (depth > 8 || typeof value !== "object" || value === null) return
  if (isNode(value)) yield value
  for (const child of Object.values(value)) yield* nodes(child, depth + 1)
}

function isRecipe(node: Node): boolean {
  return list(node["@type"]).some(
    (type) => typeof type === "string" && /(?:^|[/:#])Recipe$/.test(type)
  )
}

function list(value: unknown): unknown[] {
  if (value === undefined || value === null) return []
  return Array.isArray(value) ? value : [value]
}

function instructions(value: unknown, depth = 0): string[] {
  if (depth > 4) return []
  return list(value).flatMap((item): string[] => {
    if (typeof item === "string") return paragraphs(item)
    if (!isNode(item)) return []
    return item.itemListElement
      ? instructions(item.itemListElement, depth + 1)
      : paragraphs(str(item.text ?? item.name ?? item.description))
  })
}

function paragraphs(value: string): string[] {
  const broken = value.replace(/<\s*(?:br|\/p|\/li|\/div)\b[^>]*>/gi, "\n")
  return splitLines(decodeHTMLStrict(stripTags(broken)))
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
}

function lines(values: string[]): string[] {
  return values
    .filter(Boolean)
    .slice(0, RECIPE_LIMITS.lines)
    .map((line) => clip(line, RECIPE_LIMITS.line))
}

function text(value: unknown): string {
  return decodeHTMLStrict(stripTags(str(value)))
    .replace(/\s+/g, " ")
    .trim()
}

function str(value: unknown): string {
  if (typeof value === "string") return value
  if (typeof value === "number") return String(value)
  if (Array.isArray(value)) return str(value[0])
  return isNode(value) ? str(value["@value"]) : ""
}

function servings(value: unknown): string {
  const yields = list(value).map(text).filter(Boolean)
  return yields.find((item) => /[a-z]/i.test(item)) ?? yields[0] ?? ""
}

function duration(value: unknown): string {
  const raw = text(value)
  const total = isoMinutes(raw)
  if (total === undefined) return raw
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  return [hours && `${hours} hr`, minutes && `${minutes} min`]
    .filter(Boolean)
    .join(" ")
}

function isoMinutes(iso: string): number | undefined {
  try {
    return Math.round(Temporal.Duration.from(iso).total("minutes"))
  } catch {
    return undefined
  }
}

function clip(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value
}

function stripTags(value: string): string {
  let stripped = value.replace(
    /<\/?(?:p|br|li|ol|ul|div|h\d|tr|td|th)\b[^>]*>/gi,
    " "
  )
  for (let previous = ""; stripped !== previous;) {
    previous = stripped
    stripped = stripped.replace(/<[a-z/!?][^>]*(?:>|$)/gi, "")
  }
  return stripped
}
