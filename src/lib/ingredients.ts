const measure =
  /^((?:\d+(?:[./]\d+|\s+\d+\/\d+|\s?[¼½¾⅐-⅞])?|[¼½¾⅐-⅞])(?:\s*(?:cups?|t(?:ea|able)spoons?|tbsp|tsp|oz|ounces?|lbs?|pounds?|[km]?g|grams?|ml|liters?|pinch(?:es)?|cloves?|sticks?|cans?)\.?)?)\s+(.+)$/i

export function splitIngredient(line: string) {
  const match = measure.exec(line)
  return { amount: match?.[1], name: match?.[2] ?? line }
}

export type StepPart = { text: string; amount?: string }

interface Ingredient {
  amount?: string
  mentions: number
}

function ingredientNames(ingredients: string[]) {
  const names = new Map<string, Ingredient | undefined>()
  for (const line of ingredients) {
    const { amount, name } = splitIngredient(line)
    const stem = name
      .split(/[,;(]/)[0]
      ?.trim()
      .toLowerCase()
      .replace(/^of /, "")
    if (!stem || !/^[a-z-]+(?: [a-z-]+){0,4}$/.test(stem)) continue
    const ingredient = {
      amount: /\b(?:divided|plus|optional)\b/i.test(line) ? undefined : amount,
      mentions: 0,
    }
    const aliases = new Set([
      stem,
      stem.replace(
        /^(?:(?:ripe|large|medium|small|fresh|melted|unsalted|chopped|all-purpose|granulated|kosher) )+/,
        ""
      ),
      stem.replace(/ extract$/, ""),
    ])
    for (const alias of aliases) {
      names.set(alias, names.has(alias) ? undefined : ingredient)
    }
  }
  return names
}

const introduction =
  /(?:\b(?:add|in|with|combine|mix|beat|mash|whisk|sprinkle|melt|pour|fold|sift|toss|then|and|stir|heat|blend|using)|,)\s+$/i
const qualifier =
  /^\s+(?:mixture|sauce|paste|water|liquid|syrup|to taste|as needed|a little at a time)\b/i

function findIngredients(
  step: string,
  names: ReturnType<typeof ingredientNames>
) {
  const longestFirst = [...names.keys()].toSorted((a, b) => b.length - a.length)
  const anyName = new RegExp(
    `(?<![\\p{L}-])(?:${longestFirst.join("|")})(?![\\p{L}-])`,
    "giu"
  )
  return [...step.matchAll(anyName)].flatMap(({ 0: text, index }) => {
    const ingredient = names.get(text.toLowerCase())
    const after = step.slice(index + text.length)
    const usedAsVerb =
      /^(?:butter|oil|flour|salt)$/i.test(text) &&
      /^\s+(?:a|an|the|your)\b/i.test(after)
    if (!ingredient?.amount || usedAsVerb) return []

    ingredient.mentions++
    const before = step.slice(0, index).replace(/\bthe $/i, "")
    if (!introduction.test(before) || qualifier.test(after)) return []
    const end = index + text.length
    return [{ start: before.length, end, text, ingredient }]
  })
}

export function inlineIngredients(
  ingredients: string[],
  steps: string[]
): StepPart[][] {
  const names = ingredientNames(ingredients)
  const matches = steps.map((step) => ({
    step,
    mentions: findIngredients(step, names),
  }))
  return matches.map(({ step, mentions }) => {
    const parts: StepPart[] = []
    let start = 0
    for (const mention of mentions) {
      if (mention.ingredient.mentions !== 1) continue
      parts.push(
        { text: step.slice(start, mention.start) },
        { amount: mention.ingredient.amount, text: mention.text }
      )
      start = mention.end
    }
    if (start < step.length) parts.push({ text: step.slice(start) })
    return parts
  })
}
