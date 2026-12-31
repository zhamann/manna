import { IconWorldDownload } from "@tabler/icons-react"
import { actions } from "astro:actions"
import { useRef, useState } from "react"

import { TextField } from "@/components/text-field"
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
import { Spinner } from "@/components/ui/spinner"
import { useAction } from "@/components/use-action"
import { formText } from "@/lib/form"
import type { ImportedRecipe } from "@/server/import"

export function ImportRecipeDialog({
  onImport,
}: {
  onImport: (recipe: ImportedRecipe) => void
}) {
  const [open, setOpen] = useState(false)
  const urlInput = useRef<HTMLInputElement>(null)
  const { run, pending, clear, message, fieldError } = useAction(
    actions.importRecipe,
    (recipe) => {
      changeOpen(false)
      onImport(recipe)
    }
  )

  function changeOpen(nextOpen: boolean) {
    clear()
    setOpen(nextOpen)
  }

  function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    // WARNING: React bubbles events through portals; without this the outer form submits.
    event.stopPropagation()
    run({ url: formText(new FormData(event.currentTarget), "url") })
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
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
          <TextField
            ref={urlInput}
            name="url"
            label="Web address"
            type="url"
            inputMode="url"
            placeholder="https://example.com/banana-bread"
            autoComplete="off"
            required
            error={fieldError("url") ?? message}
            onChange={clear}
          />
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
