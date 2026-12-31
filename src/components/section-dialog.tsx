import { IconCheck, IconFolderPlus } from "@tabler/icons-react"
import { actions } from "astro:actions"
import { useRef, useState, type RefObject } from "react"

import { TextField } from "@/components/text-field"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useAction } from "@/components/use-action"
import { capitalize } from "@/lib/capitalize"
import { formText } from "@/lib/form"
import { APP_HUE, HUES, type Hue } from "@/lib/hues"
import type { Section, SectionInput } from "@/server/library"

type Draft = { kind: "new"; color: Hue } | { kind: "edit"; section: Section }

const save = async (draft: Draft, input: SectionInput) =>
  draft.kind === "edit"
    ? actions.updateSection({ ...input, id: draft.section.id })
    : actions.createSection(input)

function SectionForm({
  draft,
  nameInput,
}: {
  draft: Draft
  nameInput: RefObject<HTMLInputElement | null>
}) {
  const initial =
    draft.kind === "edit" ? draft.section : { name: "", color: draft.color }
  const [color, setColor] = useState(initial.color)
  const { run, pending, message, fieldError } = useAction<
    SectionInput,
    unknown
  >(
    (input) => save(draft, input),
    () => window.location.reload()
  )

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        run({
          name: formText(new FormData(event.currentTarget), "name"),
          color,
        })
      }}
      className="grid gap-6"
    >
      <DialogHeader>
        <DialogTitle>
          {draft.kind === "edit" ? "Edit section" : "New section"}
        </DialogTitle>
      </DialogHeader>
      <TextField
        ref={nameInput}
        name="name"
        label="Name"
        placeholder="Baking"
        autoComplete="off"
        required
        defaultValue={initial.name}
        error={fieldError("name") ?? message}
      />
      <FieldSet>
        <FieldLegend variant="label">Color</FieldLegend>
        <ToggleGroup
          value={[color]}
          onValueChange={([value]) =>
            setColor(HUES.find((hue) => hue === value) ?? color)
          }
          spacing={1}
          className="flex-wrap"
        >
          {HUES.map((hue) => (
            <ToggleGroupItem
              key={hue}
              value={hue}
              aria-label={capitalize(hue)}
              className="size-10 px-0"
            >
              <span
                data-hue={hue}
                className="flex size-6 items-center justify-center rounded-full bg-swatch text-primary-foreground"
              >
                <IconCheck className="hidden size-3.5 group-aria-pressed/toggle:block" />
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FieldSet>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={pending}>
          {draft.kind === "edit" ? "Save" : "Create section"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function EditSectionDialog({
  section,
  open,
  onOpenChange,
}: {
  section: Section
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const nameInput = useRef<HTMLInputElement>(null)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent initialFocus={nameInput}>
        <SectionForm draft={{ kind: "edit", section }} nameInput={nameInput} />
      </DialogContent>
    </Dialog>
  )
}

export function NewSectionDialog({
  color,
  trigger,
}: {
  color: Hue
  trigger: React.ReactElement
}) {
  const nameInput = useRef<HTMLInputElement>(null)
  return (
    <Dialog>
      <DialogTrigger render={trigger}>
        <IconFolderPlus />
        <span>New section</span>
      </DialogTrigger>
      <DialogContent initialFocus={nameInput}>
        <SectionForm draft={{ kind: "new", color }} nameInput={nameInput} />
      </DialogContent>
    </Dialog>
  )
}

export function NewSectionButton({
  variant = "default",
}: {
  variant?: "default" | "ghost"
}) {
  return (
    <NewSectionDialog color={APP_HUE} trigger={<Button variant={variant} />} />
  )
}
