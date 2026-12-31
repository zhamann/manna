# Manna

Manna is a simple, fast, self-hosted recipe app. The cookbook lists recipes by section. Search opens the sidebar. Cook mode shows one step at a time. It must work well on phones, tablets, and desktops.

## Stack

- Astro 7 with server rendering (`@astrojs/node`, standalone) and React 19 islands for interactive UI.
- shadcn/ui on Base UI (`base-luma` style), Tabler icons, Tailwind CSS 4.
- Bun installs packages and runs scripts; Node runs the server.

## Commands

- Scripts are the standard set: `dev`, `build`, `preview`, `verify`, `lint`, `format`, `typecheck`, `test`. Always use `bun run <script>`: bare `bun test` and `bun build` are Bun's own tools.
- After a change, run `bun run verify` whole and read all of its output: not its parts, and not piped through `grep` or `tail`. It runs every check CI runs. `bun fmt` fixes formatting. Commits lint staged files; pushes run `verify` again.
- `bun run lint` (rules in `bunfig.toml`) is the only linter. Don't add another. Its type-aware rules need the types `bunx astro sync` generates.
- `bun fmt` hands `.astro` files to Prettier, so Prettier and its Astro and Tailwind plugins stay installed.

## Code

- Follow what the lint rules say. Don't silence a rule. If one is wrong for this app, say so in the pull request.
- No comments, apart from a single-line `// WARNING:` for a hazard someone will step on again. Make the code explain itself with names, types and small functions. Reasons go in the pull request.
- Keep `.astro` frontmatter to imports, props and calls into `.ts` modules. `bun lint` can't read `.astro` files, so logic there goes unchecked.
- Read database rows through their zod schemas in `src/server/library.ts`, never with a cast.
- Read settings from `astro:env/server`, declared in the `env.schema` of `astro.config.ts`. Nothing else reads `process.env`.

## Tests

- Tests run with Vitest, because the server code needs Vite (`node:sqlite`, `import.meta.glob`). Use the real implementation: a real database, and local HTTP servers for the import tests. Use spies only to observe.
- Code that needs a browser API takes the part it uses as a parameter, so its test passes a small hand-written object in its place, as `src/lib/wake-lock.test.ts` does. No mocking libraries, and never write `process.env` in a test.
- Put tests beside their subject as `name.test.ts`; use `it.each` for tables of cases.

## UI conventions

- Build UI from shadcn components. Add them with `bunx shadcn@latest add <name>`.
- Never edit files in `src/components/ui/` or `src/hooks/use-mobile.ts`; they must stay updatable through the CLI, so lint and `bun fmt` skip them.
- App components compose shadcn components. Their own classes are limited to layout, spacing, and text size; no hand-built controls, menus, dialogs, or one-off colors.
- Theme changes belong in `src/styles/global.css` as tokens.
- Section hues in `src/lib/hues.ts` are markers in the sidebar and section editor. Use `data-hue` and `swatch` for markers. The cookbook uses the same theme tokens across sections.
- DM Sans is the interface font. Use `type-display` for titles, the wordmark and cook-mode steps, and `type-book` for recipe text. Both use EB Garamond.
- The logo is `src/components/manna-mark.tsx`, mirrored in `public/favicon.svg` and the home-screen icon `src/assets/apple-touch-icon.svg` (rendered to `public/apple-touch-icon.png`; the command is in the file); keep them in sync.
- iOS paints the status bar of the home-screen app in the background color of a sticky or fixed bar at the top of the page, and blurs the top of the page when there is none. Every page's top bar stays sticky with a solid background color.
- Mutations are Astro Actions in `src/actions/`; they validate input with `astro/zod`. Expected failures are thrown as a `Failure`, whose reasons and user-facing messages are one table in `src/server/failure.ts`. After a successful mutation the client reloads or navigates, so pages always render from the database.
- Every screen must work at phone, tablet, and desktop widths.

## Data

- SQLite through Node's built-in `node:sqlite`, stored at `$DATA_DIR/manna.db` (default `./data`).
- `src/server/library.ts` owns all reads and writes; the schema enforces the rules (unique section names, only empty sections can be deleted) and the library translates violations into a `Failure`.
- Schema changes are new numbered files in `src/server/migrations/`, applied in order at startup. Never edit a shipped migration.
- Tests use Vitest against an in-memory database (`openDatabase(":memory:")`).

## Git and pull requests

- All changes land through pull requests; never push to `main`.
- Branch names: `<type>/<short-description>`, e.g. `feat/cook-mode`.
- PR titles and commit messages follow Conventional Commits (`feat:`, `fix:`, `chore:`, `build:`, `docs:`, `test:`, `refactor:`).
- PRs are squash-merged once CI passes.
- Each PR tests the behavior it changes, and updates README when it changes what README documents. Keep a test only if a realistic mistake would fail it and nothing else would catch that mistake; a change that alters no behavior, such as copy or a constant, needs no test.
