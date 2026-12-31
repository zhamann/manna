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

export function nextHue(used: Hue[]): Hue {
  const uses = (hue: Hue) => used.filter((other) => other === hue).length
  return HUES.reduce((best, hue) => (uses(hue) < uses(best) ? hue : best))
}
