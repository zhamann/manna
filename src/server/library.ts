import { Buffer } from "node:buffer"
import type { DatabaseSync, StatementResultingChanges } from "node:sqlite"

import { z } from "astro/zod"

import { APP_HUE, HUES } from "@/lib/hues"
import { ILLUSTRATION_CHOICES } from "@/lib/illustrations"
import { transaction } from "./database"
import { Failure, type FailureReason } from "./failure"
import { BACKUP_SIZE_LIMIT } from "./limits"

const textList = z
  .string()
  .transform((json): unknown => JSON.parse(json))
  .pipe(z.array(z.string()))

const sectionRow = z.object({
  id: z.number(),
  name: z.string(),
  color: z.enum(HUES).catch(APP_HUE),
})
const recipeRow = z.object({
  id: z.number(),
  sectionId: z.number(),
  title: z.string(),
  illustration: z
    .enum(ILLUSTRATION_CHOICES)
    .nullable()
    .transform((choice) => choice ?? undefined)
    .optional(),
  description: z.string(),
  servings: z.string(),
  prepTime: z.string(),
  cookTime: z.string(),
  sourceUrl: z.string(),
  ingredients: textList,
  steps: textList,
  notes: z.string(),
})
const recipeTitleRow = recipeRow.pick({
  id: true,
  sectionId: true,
  title: true,
})
const summaryRow = z.object({
  id: z.number(),
  title: z.string(),
  stepCount: z.number(),
})

export type Section = z.infer<typeof sectionRow>
export type SectionInput = Omit<Section, "id">
export type SectionWithRecipes = Section & {
  recipes: { id: number; title: string }[]
}
export type Recipe = z.infer<typeof recipeRow>
export type RecipeInput = Omit<Recipe, "id">
export type RecipeSummary = z.infer<typeof summaryRow>

const SECTIONS = "SELECT id, name, color FROM sections"
const RECIPES = `SELECT id, section_id AS sectionId, title, illustration,
  description, servings, prep_time AS prepTime, cook_time AS cookTime,
  source_url AS sourceUrl, ingredients, steps, notes FROM recipes`

const violations = new Map<unknown, FailureReason>([
  [787, "section-not-found"],
  [1811, "section-not-empty"],
  [2067, "duplicate-section"],
])

function write<T>(db: DatabaseSync, change: () => T): T {
  try {
    return transaction(db, change)
  } catch (error) {
    const reason =
      error instanceof Error && "errcode" in error
        ? violations.get(error.errcode)
        : undefined
    throw reason ? new Failure(reason) : error
  }
}

function grow<T>(db: DatabaseSync, change: () => T): T {
  return write(db, () => {
    const result = change()
    const size = Buffer.byteLength(JSON.stringify(exportLibrary(db)))
    if (size > BACKUP_SIZE_LIMIT) throw new Failure("library-full")
    return result
  })
}

function expectChange(
  { changes }: StatementResultingChanges,
  missing: FailureReason
) {
  if (changes === 0) throw new Failure(missing)
}

export function listSections(db: DatabaseSync): SectionWithRecipes[] {
  const sections = z
    .array(sectionRow)
    .parse(db.prepare(`${SECTIONS} ORDER BY name COLLATE NOCASE`).all())
  const recipes = z.array(recipeTitleRow).parse(
    db
      .prepare(
        `SELECT id, section_id AS sectionId, title FROM recipes
         ORDER BY title COLLATE NOCASE`
      )
      .all()
  )

  return sections.map(({ id, name, color }) => ({
    id,
    name,
    color,
    recipes: recipes
      .filter((recipe) => recipe.sectionId === id)
      .map((recipe) => ({ id: recipe.id, title: recipe.title })),
  }))
}

export function createSection(
  db: DatabaseSync,
  { name, color }: SectionInput
): Section {
  return grow(db, () => {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO sections (name, color) VALUES (?, ?)")
      .run(name, color)
    return { id: Number(lastInsertRowid), name, color }
  })
}

export function updateSection(
  db: DatabaseSync,
  id: number,
  { name, color }: SectionInput
) {
  grow(db, () =>
    expectChange(
      db
        .prepare("UPDATE sections SET name = ?, color = ? WHERE id = ?")
        .run(name, color, id),
      "section-not-found"
    )
  )
}

export function deleteSection(db: DatabaseSync, id: number) {
  write(db, () =>
    expectChange(
      db.prepare("DELETE FROM sections WHERE id = ?").run(id),
      "section-not-found"
    )
  )
}

export function getRecipe(db: DatabaseSync, id: number): Recipe | undefined {
  return recipeRow
    .optional()
    .parse(db.prepare(`${RECIPES} WHERE id = ?`).get(id))
}

function recipeParams({
  illustration,
  ingredients,
  steps,
  ...recipe
}: RecipeInput) {
  return {
    ...recipe,
    illustration: illustration ?? null,
    ingredients: JSON.stringify(ingredients),
    steps: JSON.stringify(steps),
  }
}

function insertRecipe(
  db: DatabaseSync,
  recipe: RecipeInput,
  id: number | null
): number {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO recipes (id, section_id, title, illustration, description,
         servings, prep_time, cook_time, source_url, ingredients, steps, notes)
       VALUES (:id, :sectionId, :title, :illustration, :description,
         :servings, :prepTime, :cookTime, :sourceUrl, :ingredients, :steps,
         :notes)`
    )
    .run({ ...recipeParams(recipe), id })
  return Number(lastInsertRowid)
}

export function createRecipe(db: DatabaseSync, recipe: RecipeInput): number {
  return grow(db, () => insertRecipe(db, recipe, null))
}

export function updateRecipe(
  db: DatabaseSync,
  id: number,
  recipe: RecipeInput
) {
  grow(db, () =>
    expectChange(
      db
        .prepare(
          `UPDATE recipes SET section_id = :sectionId, title = :title,
             illustration = :illustration, description = :description,
             servings = :servings, prep_time = :prepTime,
             cook_time = :cookTime, source_url = :sourceUrl,
             ingredients = :ingredients, steps = :steps, notes = :notes
           WHERE id = :id`
        )
        .run({ ...recipeParams(recipe), id }),
      "recipe-not-found"
    )
  )
}

export function deleteRecipe(db: DatabaseSync, id: number) {
  expectChange(
    db.prepare("DELETE FROM recipes WHERE id = ?").run(id),
    "recipe-not-found"
  )
}

export function recordView(db: DatabaseSync, id: number, at = Date.now()) {
  db.prepare("UPDATE recipes SET viewed_at = ? WHERE id = ?").run(at, id)
}

const RECENT = {
  viewed: "WHERE viewed_at IS NOT NULL ORDER BY viewed_at DESC, id DESC",
  added: "ORDER BY id DESC",
}

export function listRecent(
  db: DatabaseSync,
  by: keyof typeof RECENT,
  limit: number
): RecipeSummary[] {
  return z.array(summaryRow).parse(
    db
      .prepare(
        `SELECT id, title, json_array_length(steps) AS stepCount
         FROM recipes ${RECENT[by]} LIMIT ?`
      )
      .all(limit)
  )
}

export const BACKUP_FORMAT = "manna-backup"
export const BACKUP_VERSION = 1

export type Backup = ReturnType<typeof exportLibrary>

export interface RestorableBackup {
  sections: (Pick<Section, "id" | "name"> & Partial<Section>)[]
  recipes: Recipe[]
}

export function exportLibrary(db: DatabaseSync) {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    sections: z
      .array(sectionRow)
      .parse(db.prepare(`${SECTIONS} ORDER BY id`).all()),
    recipes: z
      .array(recipeRow)
      .parse(db.prepare(`${RECIPES} ORDER BY id`).all()),
  } as const
}

export function restoreLibrary(
  db: DatabaseSync,
  { sections, recipes }: RestorableBackup
) {
  write(db, () => {
    db.exec("DELETE FROM recipes; DELETE FROM sections")
    const insertSection = db.prepare(
      "INSERT INTO sections (id, name, color) VALUES (?, ?, ?)"
    )
    for (const [index, { id, name, color }] of sections.entries()) {
      const fallback = HUES[index % HUES.length] ?? APP_HUE
      insertSection.run(id, name, color ?? fallback)
    }
    for (const recipe of recipes) insertRecipe(db, recipe, recipe.id)
  })
}
