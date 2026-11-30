import { IconUpload } from "@tabler/icons-react"
import { actions, isInputError } from "astro:actions"
import { useRef, useState, useTransition } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import type { Backup } from "@/server/library"

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`

export function RestoreBackup({
  sectionCount,
  recipeCount,
}: {
  sectionCount: number
  recipeCount: number
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [backup, setBackup] = useState<Backup>()
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()

  async function pick(file: File | undefined) {
    setError(undefined)
    if (!file) return
    let parsed: unknown
    try {
      parsed = JSON.parse(await file.text())
    } catch {
      setError("That file isn't valid JSON.")
      return
    }
    if (hasSectionsAndRecipes(parsed)) setBackup(parsed)
    else setError("This file isn't a Manna backup.")
  }

  function restore() {
    if (!backup) return
    startTransition(async () => {
      const result = await actions.restoreBackup(backup)
      if (!result.error) return window.location.assign("/")
      const failure = result.error
      setBackup(undefined)
      if (isInputError(failure)) setError(failure.issues[0]?.message)
      else if (failure.code === "CONTENT_TOO_LARGE")
        setError("That backup is too big to restore.")
      else setError(failure.message)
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
          void pick(event.target.files?.[0])
          event.target.value = ""
        }}
      />
      <Button variant="secondary" onClick={() => fileInput.current?.click()}>
        <IconUpload />
        Restore
      </Button>
      <FieldError>{error}</FieldError>
      <AlertDialog
        open={backup !== undefined}
        onOpenChange={(open) => !open && setBackup(undefined)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Replace everything with this backup?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Your {count(sectionCount, "section")} and{" "}
              {count(recipeCount, "recipe")} will be replaced by the{" "}
              {count(backup?.sections?.length ?? 0, "section")} and{" "}
              {count(backup?.recipes?.length ?? 0, "recipe")} in the backup.
              This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={restore}
            >
              Replace everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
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
