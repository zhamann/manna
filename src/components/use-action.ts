import { isInputError, type ActionError } from "astro:actions"
import { useState, useTransition } from "react"

type Result<Output> =
  { data: Output; error: undefined } | { data: undefined; error: ActionError }

type Failure =
  | { kind: "none" }
  | { kind: "message"; message: string }
  | { kind: "fields"; fields: Record<string, string[] | undefined> }

function toFailure(error: ActionError): Failure {
  return isInputError(error)
    ? { kind: "fields", fields: error.fields }
    : { kind: "message", message: error.message }
}

export function useAction<Input, Output>(
  action: (input: Input) => Promise<Result<Output>>,
  onSuccess: (output: Output) => void
) {
  const [failure, setFailure] = useState<Failure>({ kind: "none" })
  const [pending, startTransition] = useTransition()

  return {
    pending,
    message: failure.kind === "message" ? failure.message : undefined,
    fieldError: (name: string) =>
      failure.kind === "fields" ? failure.fields[name]?.[0] : undefined,
    clear: () => setFailure({ kind: "none" }),
    run: (input: Input) =>
      startTransition(async () => {
        const result = await action(input)
        if (result.error) setFailure(toFailure(result.error))
        else onSuccess(result.data)
      }),
  }
}
