export interface Point {
  x: number
  y: number
}

export const SWIPE_SLOP = 10

export const SWIPE_DISTANCE = 48

export function readSwipe(
  start: Point,
  current: Point
): "left" | "right" | "scroll" | undefined {
  const dx = current.x - start.x
  const dy = current.y - start.y
  if (Math.hypot(dx, dy) < SWIPE_SLOP) return undefined
  if (Math.abs(dy) >= Math.abs(dx)) return "scroll"
  if (Math.abs(dx) < SWIPE_DISTANCE) return undefined
  return dx > 0 ? "right" : "left"
}
