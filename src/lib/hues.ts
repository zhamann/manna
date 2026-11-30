export const HUES = [
  "orange",
  "blue",
  "green",
  "rose",
  "honey",
  "violet",
  "teal",
  "tomato",
] as const

export type Hue = (typeof HUES)[number]

export const APP_HUE: Hue = "orange"

export const HUE_LABELS: Record<Hue, string> = {
  orange: "Orange",
  blue: "Blue",
  green: "Green",
  rose: "Rose",
  honey: "Honey",
  violet: "Violet",
  teal: "Teal",
  tomato: "Tomato",
}

export function isHue(value: unknown): value is Hue {
  return HUES.some((hue) => hue === value)
}

export function hueAt(index: number): Hue {
  return HUES[index % HUES.length] ?? APP_HUE
}

export function nextHue(used: Iterable<Hue>): Hue {
  const counts = new Map<Hue, number>(HUES.map((hue) => [hue, 0]))
  for (const hue of used) counts.set(hue, (counts.get(hue) ?? 0) + 1)
  return HUES.reduce((best, hue) =>
    counts.get(hue)! < counts.get(best)! ? hue : best
  )
}
