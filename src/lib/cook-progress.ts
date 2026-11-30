const storageKey = (recipeId: number) => `cook-step:${recipeId}`

export function savedStep(
  recipeId: number,
  stepCount: number
): number | undefined {
  try {
    const stored = localStorage.getItem(storageKey(recipeId))
    if (stored === null) return undefined
    const step = Number(stored)
    return Number.isInteger(step) && step >= 0 && step < stepCount
      ? step
      : undefined
  } catch {
    return undefined
  }
}

export function saveStep(recipeId: number, step: number | undefined) {
  forgetIfStorageIsUnavailable(() => {
    if (step === undefined) localStorage.removeItem(storageKey(recipeId))
    else localStorage.setItem(storageKey(recipeId), String(step))
  })
}

function forgetIfStorageIsUnavailable(remember: () => void) {
  try {
    remember()
  } catch {
    return
  }
}
