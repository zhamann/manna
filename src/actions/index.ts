import { defineAction } from "astro:actions"
import { z } from "astro/zod"

import { getDatabase } from "@/server/database"
import { importRecipe } from "@/server/import"
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  createRecipe,
  createSection,
  deleteRecipe,
  deleteSection,
  restoreLibrary,
  updateRecipe,
  updateSection,
} from "@/server/library"
import { RECIPE_LIMITS } from "@/server/limits"
import { ILLUSTRATION_CHOICES } from "@/lib/illustrations"
import { HUES } from "@/lib/hues"

const idField = z.number().int().positive()
const section = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name.")
    .max(100, "Keep it under 100 characters."),
  color: z.enum(HUES, "Pick a color."),
})

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max.toLocaleString("en-US")} characters.`)
const linesField = z
  .array(text(RECIPE_LIMITS.line))
  .max(
    RECIPE_LIMITS.lines,
    `Keep the list under ${RECIPE_LIMITS.lines} entries.`
  )
  .transform((lines) => lines.filter(Boolean))

const webAddress = z.url({
  protocol: /^https?$/,
  error: "Enter a full web address, like https://example.com.",
})

const recipe = z.object({
  sectionId: idField,
  illustration: z.enum(ILLUSTRATION_CHOICES).optional(),
  title: text(RECIPE_LIMITS.title).min(1, "Enter a title."),
  description: text(RECIPE_LIMITS.description),
  servings: text(RECIPE_LIMITS.detail),
  prepTime: text(RECIPE_LIMITS.detail),
  cookTime: text(RECIPE_LIMITS.detail),
  sourceUrl: z.union([z.literal(""), webAddress]),
  ingredients: linesField,
  steps: linesField,
  notes: text(RECIPE_LIMITS.notes),
})

const pastedAddress = z.preprocess(
  (value) =>
    typeof value === "string" && !value.includes("://")
      ? `https://${value.trim()}`
      : value,
  z.string().trim().pipe(webAddress)
)

const unique = (ids: number[]) => new Set(ids).size === ids.length

const backup = z
  .object({
    format: z.literal(BACKUP_FORMAT, "This file isn't a Manna backup."),
    version: z.literal(
      BACKUP_VERSION,
      "This backup is from a newer version of the app."
    ),
    sections: z.array(section.partial({ color: true }).extend({ id: idField })),
    recipes: z.array(recipe.extend({ id: idField })),
  })
  .refine(
    ({ sections, recipes }) =>
      unique(sections.map(({ id }) => id)) &&
      unique(recipes.map(({ id }) => id)),
    "The backup lists the same section or recipe twice."
  )

export const server = {
  importRecipe: defineAction({
    input: z.object({ url: pastedAddress }),
    handler: ({ url }) => importRecipe(url),
  }),
  createSection: defineAction({
    input: section,
    handler: (input) => createSection(getDatabase(), input),
  }),
  updateSection: defineAction({
    input: section.extend({ id: idField }),
    handler: ({ id, ...input }) => updateSection(getDatabase(), id, input),
  }),
  deleteSection: defineAction({
    input: z.object({ id: idField }),
    handler: ({ id }) => deleteSection(getDatabase(), id),
  }),
  createRecipe: defineAction({
    input: recipe,
    handler: (input) => ({ id: createRecipe(getDatabase(), input) }),
  }),
  updateRecipe: defineAction({
    input: recipe.extend({ id: idField }),
    handler: ({ id, ...input }) => updateRecipe(getDatabase(), id, input),
  }),
  deleteRecipe: defineAction({
    input: z.object({ id: idField }),
    handler: ({ id }) => deleteRecipe(getDatabase(), id),
  }),
  restoreBackup: defineAction({
    input: backup,
    handler: (input) => restoreLibrary(getDatabase(), input),
  }),
}
