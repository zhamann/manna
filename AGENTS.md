# Manna

Manna is a simple, fast, self-hosted recipe app. Recipes live in sections shown in a sidebar; each recipe has a lyrics-style cook mode for following steps while cooking. It must work well on phones, tablets, and desktops.

## Stack

- Astro 7 with server rendering (`@astrojs/node`, standalone) and React 19 islands for interactive UI.
- shadcn/ui, `base-luma` style (Base UI primitives), Tabler icons, Tailwind CSS 4.
- Node 26 (see `.node-version`) runs the app and its tools; Bun (see `packageManager` in `package.json`) installs packages and runs scripts.

## Commands

- `bun run dev`: start the dev server.
- `bun run build` / `bun run preview`: build and run the production server.
- `bun run verify`: every check CI runs (types, lint, format, tests). `bun install` turns on Git hooks that format and lint staged files on commit and run `verify` on push. `bun fmt` formats everything with the options in `.prettierrc`, running Prettier itself only for `.astro` files. The linter is Bun's, from the canary pinned in `tools/lint`, because stable Bun doesn't ship it yet. Keep the `run` in the others: `bun test` and `bun build` are Bun's own commands, not these scripts.

## Code

- `bun run lint` runs `bun lint` from the canary in `tools/lint` with the rules in `bunfig.toml`. It's the only linter: don't add oxlint, ESLint or a lint plugin package. Follow what its rules say; don't silence one. If one is wrong for this app, say so in the pull request.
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
- To style a link as a button, use `cn(buttonVariants({ ... }))`. `buttonVariants` alone doesn't resolve conflicting classes, so variants like `outline` lose their border.
- Theme changes belong in `src/styles/global.css` as tokens.
- The look is color on white: each page sits on a white card beside a sidebar in its hue's soft gradient. Every section has a hue (`src/lib/hues.ts`), and orange is Manna's own, used where no section applies. Set `data-hue` on an element and the theme tokens inside it (`primary`, `secondary`, `sidebar`, `swatch`, …) take that hue; pages pass theirs to the layout. Buttons are the hue's deep shade, pale fills (chips, panels, tiles) are `secondary`, and small marks (dots) are `swatch`. Cook mode is always dark, over the hue's gradient (`surface-cook`), with frosted `secondary` controls. Use theme tokens, never raw colors.
- Everything is set in Instrument Sans. Big display text (page and recipe titles, the wordmark, cook-mode steps) adds the `type-display` utility for its weight, width, and tight tracking.
- The logo is `src/components/manna-mark.tsx`, drawn in orange's tint on its deep shade (in the sidebar it takes the page's hue instead), and is mirrored in `public/favicon.svg` and the home-screen icon `src/assets/apple-touch-icon.svg` (rendered to `public/apple-touch-icon.png`; the command is in the file); keep them in sync.
- iOS paints the status bar of the home-screen app in the background color of a sticky or fixed bar at the top of the page, and blurs the top of the page when there is none. Every page's top bar stays sticky with a solid background color, and the gradient under it starts from that color.
- Mutations are Astro Actions in `src/actions/`; they validate input with `astro/zod` and map `LibraryError` codes to user-facing messages. After a successful mutation the client reloads or navigates, so pages always render from the database.
- Every screen must work at phone, tablet, and desktop widths.

## Data

- SQLite through Node's built-in `node:sqlite`, stored at `$DATA_DIR/manna.db` (default `./data`).
- `src/server/library.ts` owns all reads and writes; the schema enforces the rules (unique section names, only empty sections can be deleted) and the library translates violations into `LibraryError` codes.
- Schema changes are new numbered files in `src/server/migrations/`, applied in order at startup. Never edit a shipped migration.
- Tests use Vitest against an in-memory database (`openDatabase(":memory:")`). Don't add Playwright as a dependency.

## Git and pull requests

- All changes land through pull requests; never push to `main`.
- Branch names: `<type>/<short-description>`, e.g. `feat/cook-mode`.
- PR titles and commit messages follow Conventional Commits (`feat:`, `fix:`, `chore:`, `build:`, `docs:`, `test:`, `refactor:`).
- PRs are squash-merged once CI passes.
- Each PR carries its own tests and README updates.
