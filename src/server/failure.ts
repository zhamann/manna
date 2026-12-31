import { ActionError, type ActionErrorCode } from "astro:actions"

const failures = {
  "duplicate-section": {
    code: "CONFLICT",
    message: "A section with that name already exists.",
  },
  "section-not-empty": {
    code: "CONFLICT",
    message: "Move or delete this section's recipes first.",
  },
  "section-not-found": {
    code: "NOT_FOUND",
    message: "That section no longer exists.",
  },
  "recipe-not-found": {
    code: "NOT_FOUND",
    message: "That recipe no longer exists.",
  },
  "library-full": {
    code: "CONTENT_TOO_LARGE",
    message:
      "Your library is too big to back up. Shorten or delete recipes to make room.",
  },
  "blocked-address": {
    code: "FORBIDDEN",
    message:
      "That address is on a private network. Import from a public website.",
  },
  unreachable: {
    code: "BAD_GATEWAY",
    message: "Couldn't load that page. Check the address and try again.",
  },
  refused: {
    code: "BAD_GATEWAY",
    message:
      "That site doesn't allow importing. Copy the recipe in yourself instead.",
  },
  "not-a-page": {
    code: "UNSUPPORTED_MEDIA_TYPE",
    message: "That address isn't a web page.",
  },
  "too-large": {
    code: "CONTENT_TOO_LARGE",
    message: "That page is too big to import.",
  },
  "no-recipe": {
    code: "UNPROCESSABLE_CONTENT",
    message:
      "Couldn't find a recipe on that page. Enter it yourself, or try another site.",
  },
} satisfies Record<string, { code: ActionErrorCode; message: string }>

export type FailureReason = keyof typeof failures

export class Failure extends ActionError {
  readonly #reason: FailureReason

  constructor(reason: FailureReason) {
    super(failures[reason])
    this.#reason = reason
  }

  // WARNING: Astro sends an ActionError's own fields to the browser, so keep the reason off them.
  get reason() {
    return this.#reason
  }
}
