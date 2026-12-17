export const ILLUSTRATIONS = [
  "apple",
  "banana",
  "bread",
  "garlic",
  "lemon",
  "mushroom",
  "pasta",
  "pie",
  "soup",
  "tomato",
] as const
export type Illustration = (typeof ILLUSTRATIONS)[number]
export const ILLUSTRATION_CHOICES = ["none", ...ILLUSTRATIONS] as const
export type IllustrationChoice = (typeof ILLUSTRATION_CHOICES)[number]

const subjects: Record<Illustration, RegExp> = {
  apple: /\bapples?\b/i,
  banana: /\bbananas?\b/i,
  bread: /\b(?:bread|loaf|sourdough|focaccia)\b/i,
  garlic: /\bgarlic\b/i,
  lemon: /\blemons?\b/i,
  mushroom: /\b(?:mushrooms?|shiitake|portobello)\b/i,
  pasta: /\b(?:pasta|spaghetti|linguine|fettuccine|tagliatelle)\b/i,
  pie: /\b(?:pie|tart|quiche)\b/i,
  soup: /\b(?:soup|stew|chowder|bisque|chili)\b/i,
  tomato: /\btomato(?:es)?\b/i,
}

export function illustrationFor({
  illustration,
  title,
  ingredients,
}: {
  illustration?: IllustrationChoice
  title: string
  ingredients: string[]
}) {
  if (illustration === "none") return undefined
  if (illustration) return illustration
  const subject = ILLUSTRATIONS.find((key) => subjects[key].test(title))
  if (subject) return subject
  for (const line of ingredients) {
    const ingredient = ILLUSTRATIONS.find((key) => subjects[key].test(line))
    if (ingredient) return ingredient
  }
  return undefined
}
