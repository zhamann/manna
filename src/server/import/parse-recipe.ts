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
    const node = findRecipe(parseJson(script))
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

function findRecipe(value: unknown, depth = 0): Node | undefined {
  if (depth > 8 || !value || typeof value !== "object") return undefined
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findRecipe(item, depth + 1)
      if (found) return found
    }
    return undefined
  }
  if (!isNode(value)) return undefined
  const node = value
  if (list(node["@type"]).some((type) => typeName(type) === "Recipe")) {
    return node
  }
  for (const child of Object.values(node)) {
    const found = findRecipe(child, depth + 1)
    if (found) return found
  }
  return undefined
}

function typeName(type: unknown): string | undefined {
  return typeof type === "string" ? type.split(/[/:#]/).pop() : undefined
}

function list(value: unknown): unknown[] {
  if (value === undefined || value === null) return []
  return Array.isArray(value) ? value : [value]
}

function instructions(value: unknown, depth = 0): string[] {
  if (depth > 4) return []
  if (typeof value === "string") return paragraphs(value)
  return list(value).flatMap((item): string[] => {
    if (typeof item === "string") return paragraphs(item)
    if (!isNode(item)) return []
    const node = item
    if (node.itemListElement) {
      return instructions(node.itemListElement, depth + 1)
    }
    return paragraphs(str(node.text ?? node.name ?? node.description))
  })
}

function paragraphs(value: string): string[] {
  const broken = value.replace(/<\s*(?:br|\/p|\/li|\/div)\b[^>]*>/gi, "\n")
  return splitLines(decodeEntities(stripTags(broken)))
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
  return decodeEntities(stripTags(str(value)))
    .replace(/\s+/g, " ")
    .trim()
}

function str(value: unknown): string {
  if (typeof value === "string") return value
  if (typeof value === "number") return String(value)
  if (Array.isArray(value)) return str(value[0])
  if (value && typeof value === "object" && "@value" in value) {
    return str(value["@value"])
  }
  return ""
}

function servings(value: unknown): string {
  const yields = list(value).map(text).filter(Boolean)
  return yields.find((item) => /[a-z]/i.test(item)) ?? yields[0] ?? ""
}

const isoDuration =
  /^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i

function duration(value: unknown): string {
  const raw = text(value)
  const match = isoDuration.exec(raw)
  if (!match || raw.toUpperCase() === "P" || raw.toUpperCase() === "PT") {
    return raw
  }
  const [days = 0, hours = 0, minutes = 0, seconds = 0] = match
    .slice(1)
    .map((part) => Number(part ?? 0))
  const total = Math.round(days * 24 * 60 + hours * 60 + minutes + seconds / 60)
  if (total <= 0) return ""
  const h = Math.floor(total / 60)
  const m = total % 60
  return [h && `${h} hr`, m && `${m} min`].filter(Boolean).join(" ")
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

const namedEntities: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  deg: "°",
  frac12: "½",
  frac13: "⅓",
  frac14: "¼",
  frac23: "⅔",
  frac34: "¾",
  times: "×",
  eacute: "é",
  egrave: "è",
  agrave: "à",
  ccedil: "ç",
  ntilde: "ñ",
  uuml: "ü",
  ouml: "ö",
  auml: "ä",
}

function decodeEntities(value: string): string {
  return value.replace(
    /&(?:#(\d+)|#x([\da-f]+)|([a-z][a-z\d]*));/gi,
    (entity, decimal: string, hex: string, name: string) => {
      if (decimal || hex) {
        const code = decimal ? Number(decimal) : parseInt(hex, 16)
        return code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : entity
      }
      return namedEntities[name.toLowerCase()] ?? entity
    }
  )
}
