const storageKey = (recipeId: number) => `cook-step:${recipeId}`

export function savedStep(
  recipeId: number,
  stepCount: number
): number | undefined {
  const stored = ifStorageAllows(() =>
    localStorage.getItem(storageKey(recipeId))
  )
  const step = Number(stored ?? NaN)
  return Number.isInteger(step) && step >= 0 && step < stepCount
    ? step
    : undefined
}

export function saveStep(recipeId: number, step: number | undefined) {
  ifStorageAllows(() =>
    step === undefined
      ? localStorage.removeItem(storageKey(recipeId))
      : localStorage.setItem(storageKey(recipeId), String(step))
  )
}

function ifStorageAllows<T>(use: () => T): T | undefined {
  try {
    return use()
  } catch {
    return undefined
  }
}
