import { mkdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { DatabaseSync } from "node:sqlite"

import { z } from "astro/zod"
import { DATA_DIR } from "astro:env/server"

// WARNING: never edit a migration after it ships; add a new file instead.
const migrations = Object.entries(
  import.meta.glob<string>("./migrations/*.sql", {
    query: "?raw",
    import: "default",
    eager: true,
  })
)
  .toSorted(([a], [b]) => a.localeCompare(b))
  .map(([, sql]) => sql)

export function openDatabase(path: string): DatabaseSync {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true })

  const db = new DatabaseSync(path)
  db.exec("PRAGMA journal_mode = WAL")
  db.exec("PRAGMA foreign_keys = ON")
  migrate(db)
  return db
}

function migrate(db: DatabaseSync) {
  const { user_version: applied } = z
    .object({ user_version: z.number() })
    .parse(db.prepare("PRAGMA user_version").get())

  for (const [index, sql] of migrations.entries()) {
    if (index < applied) continue
    transaction(db, () => {
      db.exec(sql)
      db.exec(`PRAGMA user_version = ${index + 1}`)
    })
  }
}

export function transaction<T>(db: DatabaseSync, run: () => T): T {
  db.exec("BEGIN")
  try {
    const result = run()
    db.exec("COMMIT")
    return result
  } catch (error) {
    db.exec("ROLLBACK")
    throw error
  }
}

let shared: DatabaseSync | undefined

export function getDatabase(): DatabaseSync {
  shared ??= openDatabase(join(DATA_DIR, "manna.db"))
  return shared
}
