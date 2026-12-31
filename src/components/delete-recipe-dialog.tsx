import { IconTrash } from "@tabler/icons-react"
import { actions } from "astro:actions"

import { ConfirmContent } from "@/components/confirm-content"
import { AlertDialog, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { useAction } from "@/components/use-action"

export function DeleteRecipeDialog({
  id,
  title,
}: {
  id: number
  title: string
}) {
  const remove = useAction(actions.deleteRecipe, () =>
    window.location.assign("/")
  )

  return (
    <AlertDialog onOpenChange={remove.clear}>
      <AlertDialogTrigger
        render={<Button type="button" variant="destructive" />}
      >
        <IconTrash />
        Delete
      </AlertDialogTrigger>
      <ConfirmContent
        title={`Delete “${title}”?`}
        confirm="Delete"
        pending={remove.pending}
        error={remove.message}
        onConfirm={() => remove.run({ id })}
      >
        This permanently removes the recipe.
      </ConfirmContent>
    </AlertDialog>
  )
}
