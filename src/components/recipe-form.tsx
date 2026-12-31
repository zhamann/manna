import { IconInfoCircle } from "@tabler/icons-react"
import { actions } from "astro:actions"
import { cn } from "cn"
import { Fragment, useState } from "react"

import { DeleteRecipeDialog } from "@/components/delete-recipe-dialog"
import { ImportRecipeDialog } from "@/components/import-recipe-dialog"
import { ListField } from "@/components/list-field"
import { TextField } from "@/components/text-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useAction } from "@/components/use-action"
import { capitalize } from "@/lib/capitalize"
import { formText, formTexts } from "@/lib/form"
import { ILLUSTRATION_CHOICES } from "@/lib/illustrations"
import type { ImportedRecipe } from "@/server/import"
import type { Recipe, RecipeInput, Section } from "@/server/library"

type Target =
  { kind: "new"; sectionId: number } | { kind: "edit"; recipe: Recipe }

const BLANK: Omit<RecipeInput, "sectionId"> = {
  title: "",
  description: "",
  servings: "",
  prepTime: "",
  cookTime: "",
  sourceUrl: "",
  ingredients: [""],
  steps: [""],
  notes: "",
}

const startingRecipe = (target: Target): RecipeInput =>
  target.kind === "edit"
    ? target.recipe
    : { ...BLANK, sectionId: target.sectionId }

const orBlankRow = (texts: string[]) => (texts.length > 0 ? texts : [""])

function readForm(element: HTMLFormElement): RecipeInput {
  const form = new FormData(element)
  const illustration = formText(form, "illustration")
  return {
    sectionId: Number(formText(form, "sectionId")),
    title: formText(form, "title"),
    illustration: ILLUSTRATION_CHOICES.find((name) => name === illustration),
    description: formText(form, "description"),
    servings: formText(form, "servings"),
    prepTime: formText(form, "prepTime"),
    cookTime: formText(form, "cookTime"),
    sourceUrl: formText(form, "sourceUrl"),
    ingredients: formTexts(form, "ingredients"),
    steps: formTexts(form, "steps"),
    notes: formText(form, "notes"),
  }
}

const save = async (target: Target, input: RecipeInput) => {
  if (target.kind === "new") return actions.createRecipe(input)
  const { id } = target.recipe
  const { error } = await actions.updateRecipe({ ...input, id })
  return error ? { data: undefined, error } : { data: { id }, error }
}

export function RecipeForm({
  sections,
  target,
}: {
  sections: Section[]
  target: Target
}) {
  const initial = startingRecipe(target)
  const [start, setStart] = useState<{
    imports: number
    recipe: ImportedRecipe
  }>({ imports: 0, recipe: initial })
  const { run, pending, clear, message, fieldError } = useAction(
    (input: RecipeInput) => save(target, input),
    ({ id }) => window.location.assign(`/recipes/${id}`)
  )

  const text = (
    name: Exclude<keyof ImportedRecipe, "ingredients" | "steps">
  ) => ({
    name,
    defaultValue: start.recipe[name],
    error: fieldError(name),
  })

  function fill(recipe: ImportedRecipe) {
    clear()
    setStart(({ imports }) => ({
      imports: imports + 1,
      recipe: {
        ...recipe,
        ingredients: orBlankRow(recipe.ingredients),
        steps: orBlankRow(recipe.steps),
      },
    }))
  }

  function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    run(readForm(event.currentTarget))
  }

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup>
        {target.kind === "new" && (
          <div className="flex flex-col items-start gap-4">
            <ImportRecipeDialog onImport={fill} />
            {start.imports > 0 && (
              <Alert>
                <IconInfoCircle />
                <AlertTitle>
                  Imported from{" "}
                  {new URL(start.recipe.sourceUrl).hostname.replace(
                    /^www\./,
                    ""
                  )}
                </AlertTitle>
                <AlertDescription>
                  Check each field before creating the recipe.
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}
        <TextField
          key={`title-${start.imports}`}
          {...text("title")}
          label="Title"
          placeholder="Banana bread"
          required
        />
        <Field>
          <FieldLabel htmlFor="sectionId">Section</FieldLabel>
          <NativeSelect
            id="sectionId"
            name="sectionId"
            defaultValue={initial.sectionId}
            className="w-full"
          >
            {sections.map((section) => (
              <NativeSelectOption key={section.id} value={section.id}>
                {section.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="illustration">Illustration</FieldLabel>
          <NativeSelect
            id="illustration"
            name="illustration"
            defaultValue={initial.illustration ?? ""}
            className="w-full"
          >
            <NativeSelectOption value="">Automatic</NativeSelectOption>
            {ILLUSTRATION_CHOICES.map((name) => (
              <NativeSelectOption key={name} value={name}>
                {capitalize(name)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Fragment key={start.imports}>
          <TextField
            {...text("description")}
            label="Description"
            placeholder="A sentence or two about the dish."
            multiline
          />
          <div className="grid gap-7 sm:grid-cols-3 sm:gap-4">
            <TextField
              {...text("servings")}
              label="Servings"
              placeholder="1 loaf"
            />
            <TextField
              {...text("prepTime")}
              label="Prep time"
              placeholder="15 min"
            />
            <TextField
              {...text("cookTime")}
              label="Cook time"
              placeholder="1 hr"
            />
          </div>
          <TextField
            {...text("sourceUrl")}
            label="Source"
            type="url"
            inputMode="url"
            placeholder="https://example.com/banana-bread"
          />
          <ListField
            name="ingredients"
            legend="Ingredients"
            itemLabel="Ingredient"
            defaultTexts={start.recipe.ingredients}
            placeholder="2 cups flour"
            error={fieldError("ingredients")}
          />
          <ListField
            name="steps"
            legend="Steps"
            itemLabel="Step"
            defaultTexts={start.recipe.steps}
            placeholder="Preheat the oven to 350°F."
            error={fieldError("steps")}
            multiline
          />
        </Fragment>
        <TextField
          name="notes"
          defaultValue={initial.notes}
          error={fieldError("notes")}
          label="Notes"
          placeholder="Substitutions, storage, what to try next time."
          multiline
        />
        <FieldError>{message}</FieldError>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
          {target.kind === "edit" && (
            <DeleteRecipeDialog
              id={target.recipe.id}
              title={target.recipe.title}
            />
          )}
          <div className="flex flex-col-reverse gap-2 sm:ml-auto sm:flex-row">
            <a
              href={
                target.kind === "edit" ? `/recipes/${target.recipe.id}` : "/"
              }
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              Cancel
            </a>
            <Button type="submit" disabled={pending}>
              {target.kind === "edit" ? "Save changes" : "Create recipe"}
            </Button>
          </div>
        </div>
      </FieldGroup>
    </form>
  )
}
