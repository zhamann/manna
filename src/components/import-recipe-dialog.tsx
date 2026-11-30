import { IconWorldDownload } from "@tabler/icons-react"
import { actions, isInputError } from "astro:actions"
import { useId, useRef, useState, useTransition } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import type { ImportedRecipe } from "@/server/import"
import { textField } from "@/lib/form"

export function ImportRecipeDialog({
  onImport,
}: {
  onImport: (recipe: ImportedRecipe) => void
}) {
  const inputId = useId()
  const [open, setOpen] = useState(false)
  const urlInput = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()

  function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    // WARNING: React bubbles events through portals; without this the outer form submits.
    event.stopPropagation()
    const url = textField(new FormData(event.currentTarget), "url")

    startTransition(async () => {
      const result = await actions.importRecipe({ url })
      if (result.data) {
        setOpen(false)
        return onImport(result.data)
      }
      const failure = result.error
      setError(
        isInputError(failure) ? failure.fields.url?.[0] : failure.message
      )
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setError(undefined)
        setOpen(nextOpen)
      }}
    >
      <DialogTrigger render={<Button variant="outline" />}>
        <IconWorldDownload />
        Import from a link
      </DialogTrigger>
      <DialogContent initialFocus={urlInput}>
        <form onSubmit={submit} className="grid gap-6" noValidate>
          <DialogHeader>
            <DialogTitle>Import from a link</DialogTitle>
            <DialogDescription>
              Paste the address of a recipe page. Manna fills in the form for
              you to check before saving.
            </DialogDescription>
          </DialogHeader>
          <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor={inputId}>Web address</FieldLabel>
            <Input
              id={inputId}
              name="url"
              type="url"
              inputMode="url"
              placeholder="https://example.com/banana-bread"
              autoComplete="off"
              aria-invalid={error ? true : undefined}
              onChange={() => setError(undefined)}
              required
              ref={urlInput}
            />
            <FieldError>{error}</FieldError>
          </Field>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner />}
              {pending ? "Importing…" : "Import"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
