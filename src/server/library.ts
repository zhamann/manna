import { Buffer } from "node:buffer"
import type { DatabaseSync } from "node:sqlite"

import { z } from "astro/zod"

import { APP_HUE, hueAt, isHue, nextHue, type Hue } from "@/lib/hues"

import {
  ILLUSTRATION_CHOICES,
  type IllustrationChoice,
} from "@/lib/illustrations"
import { transaction } from "./database"
import { BACKUP_SIZE_LIMIT } from "./limits"

export interface Section {
  id: number
  name: string
  color: Hue
}

export type SectionInput = Pick<Section, "name" | "color">

const toHue = (color: unknown): Hue => (isHue(color) ? color : APP_HUE)

export interface SectionWithRecipes extends Section {
  recipes: { id: number; title: string }[]
}

export interface RecipeInput {
  sectionId: number
  title: string
  illustration?: IllustrationChoice
  description: string
  servings: string
  prepTime: string
  cookTime: string
  sourceUrl: string
  ingredients: string[]
  steps: string[]
  notes: string
}

export interface StoredRecipe extends RecipeInput {
  id: number
}

export interface Recipe extends StoredRecipe {
  sectionName: string
  sectionColor: Hue
}

export type LibraryErrorCode =
  | "duplicate-section"
  | "section-not-empty"
  | "section-not-found"
  | "recipe-not-found"
  | "library-full"

export class LibraryError extends Error {
  constructor(readonly code: LibraryErrorCode) {
    super(code)
  }
}

const SQLITE_CONSTRAINT_FOREIGNKEY = 787
const SQLITE_CONSTRAINT_UNIQUE = 2067
const SQLITE_CONSTRAINT_TRIGGER = 1811

function translate(
  error: unknown,
  codes: Partial<Record<number, LibraryErrorCode>>
): never {
  const errcode = z.object({ errcode: z.number() }).safeParse(error)
    .data?.errcode
  const code = codes[errcode ?? -1]
  throw code ? new LibraryError(code) : error
}

function growing<T>(db: DatabaseSync, change: () => T): T {
  return transaction(db, () => {
    const result = change()
    const size = Buffer.byteLength(JSON.stringify(exportLibrary(db)))
    if (size > BACKUP_SIZE_LIMIT) throw new LibraryError("library-full")
    return result
  })
}

export function listSections(db: DatabaseSync): SectionWithRecipes[] {
  const sections = z
    .array(sectionRow)
    .parse(
      db
        .prepare(
          "SELECT id, name, color FROM sections ORDER BY name COLLATE NOCASE"
        )
        .all()
    )
  const recipes = z
    .array(recipeTitleRow)
    .parse(
      db
        .prepare(
          "SELECT id, section_id, title FROM recipes ORDER BY title COLLATE NOCASE"
        )
        .all()
    )

  return sections.map((section) => ({
    id: section.id,
    name: section.name,
    color: toHue(section.color),
    recipes: recipes
      .filter((recipe) => recipe.section_id === section.id)
      .map(({ id, title }) => ({ id, title })),
  }))
}

export function createSection(
  db: DatabaseSync,
  name: string,
  color?: Hue
): Section {
  try {
    return growing(db, () => {
      color ??= nextHue(listSections(db).map((section) => section.color))
      const { lastInsertRowid } = db
        .prepare("INSERT INTO sections (name, color) VALUES (?, ?)")
        .run(name, color)
      return { id: Number(lastInsertRowid), name, color }
    })
  } catch (error) {
    translate(error, { [SQLITE_CONSTRAINT_UNIQUE]: "duplicate-section" })
  }
}

export function updateSection(
  db: DatabaseSync,
  id: number,
  { name, color }: SectionInput
) {
  try {
    growing(db, () => {
      const { changes } = db
        .prepare("UPDATE sections SET name = ?, color = ? WHERE id = ?")
        .run(name, color, id)
      if (changes === 0) throw new LibraryError("section-not-found")
    })
  } catch (error) {
    translate(error, { [SQLITE_CONSTRAINT_UNIQUE]: "duplicate-section" })
  }
}

export function deleteSection(db: DatabaseSync, id: number) {
  try {
    const { changes } = db.prepare("DELETE FROM sections WHERE id = ?").run(id)
    if (changes === 0) throw new LibraryError("section-not-found")
  } catch (error) {
    translate(error, { [SQLITE_CONSTRAINT_TRIGGER]: "section-not-empty" })
  }
}

const recipeRow = z.object({
  id: z.number(),
  section_id: z.number(),
  title: z.string(),
  illustration: z.enum(ILLUSTRATION_CHOICES).nullable(),
  description: z.string(),
  servings: z.string(),
  prep_time: z.string(),
  cook_time: z.string(),
  source_url: z.string(),
  ingredients: z.string(),
  steps: z.string(),
  notes: z.string(),
})

type RecipeRow = z.infer<typeof recipeRow>

const sectionRow = z.object({
  id: z.number(),
  name: z.string(),
  color: z.unknown(),
})
const recipeTitleRow = z.object({
  id: z.number(),
  section_id: z.number(),
  title: z.string(),
})
const recipeWithSectionRow = recipeRow.extend({
  section_name: z.string(),
  section_color: z.unknown(),
})
const summaryRow = z.object({
  id: z.number(),
  title: z.string(),
  sectionName: z.string(),
  sectionColor: z.unknown(),
  stepCount: z.number(),
})
const textList = z.array(z.string())

function fromRow(row: RecipeRow): StoredRecipe {
  return {
    id: row.id,
    sectionId: row.section_id,
    title: row.title,
    ...(row.illustration && { illustration: row.illustration }),
    description: row.description,
    servings: row.servings,
    prepTime: row.prep_time,
    cookTime: row.cook_time,
    sourceUrl: row.source_url,
    ingredients: textList.parse(JSON.parse(row.ingredients)),
    steps: textList.parse(JSON.parse(row.steps)),
    notes: row.notes,
  }
}

function recipeParams(recipe: RecipeInput) {
  return {
    section_id: recipe.sectionId,
    title: recipe.title,
    illustration: recipe.illustration ?? null,
    description: recipe.description,
    servings: recipe.servings,
    prep_time: recipe.prepTime,
    cook_time: recipe.cookTime,
    source_url: recipe.sourceUrl,
    ingredients: JSON.stringify(recipe.ingredients),
    steps: JSON.stringify(recipe.steps),
    notes: recipe.notes,
  }
}

export function getRecipe(db: DatabaseSync, id: number): Recipe | undefined {
  const row = db
    .prepare(
      `SELECT recipes.*, sections.name AS section_name,
         sections.color AS section_color
       FROM recipes JOIN sections ON sections.id = recipes.section_id
       WHERE recipes.id = ?`
    )
    .get(id)
  if (row === undefined) return undefined
  const recipe = recipeWithSectionRow.parse(row)
  return {
    ...fromRow(recipe),
    sectionName: recipe.section_name,
    sectionColor: toHue(recipe.section_color),
  }
}

function insertRecipe(
  db: DatabaseSync,
  recipe: RecipeInput,
  id: number | null
): number {
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO recipes (id, section_id, title, illustration, description, servings,
         prep_time, cook_time, source_url, ingredients, steps, notes)
       VALUES (:id, :section_id, :title, :illustration, :description, :servings,
         :prep_time, :cook_time, :source_url, :ingredients, :steps, :notes)`
    )
    .run({ ...recipeParams(recipe), id })
  return Number(lastInsertRowid)
}

export function createRecipe(db: DatabaseSync, recipe: RecipeInput): number {
  try {
    return growing(db, () => insertRecipe(db, recipe, null))
  } catch (error) {
    translate(error, { [SQLITE_CONSTRAINT_FOREIGNKEY]: "section-not-found" })
  }
}

export function updateRecipe(
  db: DatabaseSync,
  id: number,
  recipe: RecipeInput
) {
  try {
    growing(db, () => {
      const { changes } = db
        .prepare(
          `UPDATE recipes SET section_id = :section_id, title = :title,
             illustration = :illustration, description = :description, servings = :servings,
             prep_time = :prep_time, cook_time = :cook_time,
             source_url = :source_url, ingredients = :ingredients,
             steps = :steps, notes = :notes
           WHERE id = :id`
        )
        .run({ ...recipeParams(recipe), id })
      if (changes === 0) throw new LibraryError("recipe-not-found")
    })
  } catch (error) {
    translate(error, { [SQLITE_CONSTRAINT_FOREIGNKEY]: "section-not-found" })
  }
}

export function deleteRecipe(db: DatabaseSync, id: number) {
  const { changes } = db.prepare("DELETE FROM recipes WHERE id = ?").run(id)
  if (changes === 0) throw new LibraryError("recipe-not-found")
}

export interface RecipeSummary {
  id: number
  title: string
  sectionName: string
  sectionColor: Hue
  stepCount: number
}

const SUMMARY_COLUMNS = `recipes.id, recipes.title, sections.name AS sectionName,
  sections.color AS sectionColor, json_array_length(recipes.steps) AS stepCount
  FROM recipes JOIN sections ON sections.id = recipes.section_id`

function toSummaries(rows: unknown[]): RecipeSummary[] {
  return z
    .array(summaryRow)
    .parse(rows)
    .map((row) => ({
      id: row.id,
      title: row.title,
      sectionName: row.sectionName,
      sectionColor: toHue(row.sectionColor),
      stepCount: row.stepCount,
    }))
}

export function recordView(db: DatabaseSync, id: number, at = Date.now()) {
  db.prepare("UPDATE recipes SET viewed_at = ? WHERE id = ?").run(at, id)
}

export function listRecentlyViewed(
  db: DatabaseSync,
  limit: number
): RecipeSummary[] {
  const rows = db
    .prepare(
      `SELECT ${SUMMARY_COLUMNS}
       WHERE recipes.viewed_at IS NOT NULL
       ORDER BY recipes.viewed_at DESC, recipes.id DESC
       LIMIT ?`
    )
    .all(limit)
  return toSummaries(rows)
}

export function listRecentlyAdded(
  db: DatabaseSync,
  limit: number
): RecipeSummary[] {
  const rows = db
    .prepare(`SELECT ${SUMMARY_COLUMNS} ORDER BY recipes.id DESC LIMIT ?`)
    .all(limit)
  return toSummaries(rows)
}

export const BACKUP_FORMAT = "manna-backup"
export const BACKUP_VERSION = 1

export interface Backup {
  format: typeof BACKUP_FORMAT
  version: typeof BACKUP_VERSION
  sections: Section[]
  recipes: StoredRecipe[]
}

export type RestorableBackup = Omit<Backup, "sections"> & {
  sections: (Omit<Section, "color"> & { color?: Hue })[]
}

export function exportLibrary(db: DatabaseSync): Backup {
  const sections = z
    .array(sectionRow)
    .parse(db.prepare("SELECT id, name, color FROM sections ORDER BY id").all())
  const recipes = z
    .array(recipeRow)
    .parse(db.prepare("SELECT * FROM recipes ORDER BY id").all())

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    sections: sections.map((section) => ({
      id: section.id,
      name: section.name,
      color: toHue(section.color),
    })),
    recipes: recipes.map(fromRow),
  }
}

export function restoreLibrary(db: DatabaseSync, backup: RestorableBackup) {
  try {
    transaction(db, () => {
      db.exec("DELETE FROM recipes")
      db.exec("DELETE FROM sections")
      const insertSection = db.prepare(
        "INSERT INTO sections (id, name, color) VALUES (?, ?, ?)"
      )
      for (const [index, section] of backup.sections.entries()) {
        insertSection.run(
          section.id,
          section.name,
          section.color ?? hueAt(index)
        )
      }
      for (const recipe of backup.recipes) insertRecipe(db, recipe, recipe.id)
    })
  } catch (error) {
    translate(error, {
      [SQLITE_CONSTRAINT_UNIQUE]: "duplicate-section",
      [SQLITE_CONSTRAINT_FOREIGNKEY]: "section-not-found",
    })
  }
}
