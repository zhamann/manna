import { IconCheck, IconFolderPlus } from "@tabler/icons-react"
import { actions, isInputError } from "astro:actions"
import {
  useId,
  useRef,
  useState,
  useTransition,
  type ReactElement,
} from "react"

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
import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { APP_HUE, HUE_LABELS, HUES, isHue, type Hue } from "@/lib/hues"
import type { Section } from "@/server/library"
import { textField } from "@/lib/form"

export function SectionDialog({
  section,
  color: initialColor = APP_HUE,
  trigger,
  children,
  open,
  onOpenChange,
}: {
  section?: Section
  color?: Hue
  trigger?: ReactElement
  children?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const inputId = useId()
  const [color, setColor] = useState(section?.color ?? initialColor)
  const [error, setError] = useState<string>()
  const [pending, startTransition] = useTransition()
  const nameInput = useRef<HTMLInputElement>(null)

  function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = textField(new FormData(event.currentTarget), "name")

    startTransition(async () => {
      const result = section
        ? await actions.updateSection({ id: section.id, name, color })
        : await actions.createSection({ name, color })
      if (!result.error) return window.location.reload()
      const failure = result.error
      setError(
        isInputError(failure) ? failure.fields.name?.[0] : failure.message
      )
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setError(undefined)
        if (nextOpen && !section) setColor(initialColor)
        onOpenChange?.(nextOpen)
      }}
    >
      {trigger && <DialogTrigger render={trigger}>{children}</DialogTrigger>}
      <DialogContent data-hue={color} initialFocus={nameInput}>
        <form onSubmit={submit} className="grid gap-6">
          <DialogHeader>
            <DialogTitle>
              {section ? "Edit section" : "New section"}
            </DialogTitle>
          </DialogHeader>
          <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor={inputId}>Name</FieldLabel>
            <Input
              id={inputId}
              name="name"
              defaultValue={section?.name}
              placeholder="Baking"
              autoComplete="off"
              aria-invalid={error ? true : undefined}
              required
              ref={nameInput}
            />
            <FieldError>{error}</FieldError>
          </Field>
          <FieldSet>
            <FieldLegend variant="label">Color</FieldLegend>
            <ToggleGroup
              value={[color]}
              onValueChange={([value]) => isHue(value) && setColor(value)}
              spacing={1}
              className="flex-wrap"
            >
              {HUES.map((hue) => (
                <ToggleGroupItem
                  key={hue}
                  value={hue}
                  aria-label={HUE_LABELS[hue]}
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
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {section ? "Save" : "Create section"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function NewSectionButton({ quiet = false }: { quiet?: boolean }) {
  return (
    <SectionDialog trigger={<Button variant={quiet ? "ghost" : "default"} />}>
      <IconFolderPlus />
      New section
    </SectionDialog>
  )
}
