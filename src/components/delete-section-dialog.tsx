import { actions } from "astro:actions"

import { ConfirmContent } from "@/components/confirm-content"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useAction } from "@/components/use-action"
import type { Section } from "@/server/library"

export function DeleteSectionDialog({
  section,
  recipeCount,
  open,
  onOpenChange,
}: {
  section: Section
  recipeCount: number
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const remove = useAction(actions.deleteSection, () =>
    window.location.reload()
  )

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        remove.clear()
        onOpenChange(nextOpen)
      }}
    >
      {recipeCount > 0 ? (
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>“{section.name}” isn’t empty</AlertDialogTitle>
            <AlertDialogDescription>
              It still has {recipeCount}{" "}
              {recipeCount === 1 ? "recipe" : "recipes"}. Move or delete them
              before deleting the section.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>OK</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      ) : (
        <ConfirmContent
          title={`Delete “${section.name}”?`}
          confirm="Delete"
          pending={remove.pending}
          error={remove.message}
          onConfirm={() => remove.run({ id: section.id })}
        >
          The section is empty, so no recipes are affected.
        </ConfirmContent>
      )}
    </AlertDialog>
  )
}
