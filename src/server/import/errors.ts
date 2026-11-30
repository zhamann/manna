export type ImportErrorCode =
  | "blocked-address"
  | "unreachable"
  | "refused"
  | "not-a-page"
  | "too-large"
  | "no-recipe"

export class ImportError extends Error {
  constructor(readonly code: ImportErrorCode) {
    super(code)
  }
}
