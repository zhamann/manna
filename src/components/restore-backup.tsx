import { IconUpload } from "@tabler/icons-react"
import { actions, isInputError, type ActionError } from "astro:actions"
import { useRef, useState, useTransition } from "react"

import { ConfirmContent } from "@/components/confirm-content"
import { AlertDialog } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import type { Backup } from "@/server/library"

type State =
  | { kind: "idle" }
  | { kind: "picked"; backup: Backup }
  | { kind: "failed"; message: string }

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`

export function RestoreBackup({
  sectionCount,
  recipeCount,
}: {
  sectionCount: number
  recipeCount: number
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [state, setState] = useState<State>({ kind: "idle" })
  const [pending, startTransition] = useTransition()
  const backup = state.kind === "picked" ? state.backup : undefined

  async function pick(file: File) {
    const parsed = parseJson(await file.text())
    if (parsed === undefined) {
      setState({ kind: "failed", message: "That file isn't valid JSON." })
    } else if (hasSectionsAndRecipes(parsed)) {
      setState({ kind: "picked", backup: parsed })
    } else {
      setState({ kind: "failed", message: "This file isn't a Manna backup." })
    }
  }

  function restore(picked: Backup) {
    startTransition(async () => {
      const { error } = await actions.restoreBackup(picked)
      if (error) setState({ kind: "failed", message: explain(error) })
      else window.location.assign("/")
    })
  }

  return (
    <>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          setState({ kind: "idle" })
          if (file) void pick(file)
          event.target.value = ""
        }}
      />
      <Button variant="secondary" onClick={() => fileInput.current?.click()}>
        <IconUpload />
        Restore
      </Button>
      <FieldError>{state.kind === "failed" && state.message}</FieldError>
      <AlertDialog
        open={backup !== undefined}
        onOpenChange={(open) => !open && setState({ kind: "idle" })}
      >
        <ConfirmContent
          title="Replace everything with this backup?"
          confirm="Replace everything"
          pending={pending}
          onConfirm={() => backup && restore(backup)}
        >
          Your {count(sectionCount, "section")} and{" "}
          {count(recipeCount, "recipe")} will be replaced by the{" "}
          {count(backup?.sections.length ?? 0, "section")} and{" "}
          {count(backup?.recipes.length ?? 0, "recipe")} in the backup. This
          can’t be undone.
        </ConfirmContent>
      </AlertDialog>
    </>
  )
}

function explain(error: ActionError): string {
  if (isInputError(error)) return error.issues[0]?.message ?? error.message
  return error.code === "CONTENT_TOO_LARGE"
    ? "That backup is too big to restore."
    : error.message
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

function hasSectionsAndRecipes(value: unknown): value is Backup {
  return (
    typeof value === "object" &&
    value !== null &&
    "sections" in value &&
    Array.isArray(value.sections) &&
    "recipes" in value &&
    Array.isArray(value.recipes)
  )
}
