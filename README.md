# Manna

Manna is a self-hosted recipe app built for cooking from. Start a recipe and cook mode shows one step at a time in large type, on your phone, tablet, or desktop, and remembers your place. Where Manna can tell which ingredient a step means, it writes the amount into the step ("Stir in ⅓ cup melted butter"), so you aren't scrolling back to the ingredient list in the middle of a recipe. Paste a link to a recipe and Manna fills it in for you to check.

<p>
  <img src="docs/screenshots/cook-mode.png" width="23%" alt="Cook mode on a phone showing step 3 of 7 of banana bread in large type, with the amount of each ingredient written into the step">
  <img src="docs/screenshots/manna.png" width="75%" alt="Banana bread in Manna with ingredients beside the method and quantities in the steps">
</p>

It's open source and runs as one Docker container with a SQLite database inside, so there's no separate database to set up and no account to create. Your whole library exports as one JSON file.

## Features

- **Cook mode** shows one step at a time. Tap the step number to jump to another step, or use Previous, Next, the arrow keys or space. Ingredients sit beside the step on wide screens and in a drawer on phones. Each device remembers its place. Tap the sun icon at the top of the screen to keep the screen on while cooking. Tap it again to let the screen sleep. Browsers only allow this over HTTPS or on `localhost`, and Home Screen apps need iOS 18.4 or later.
- **Inline quantities** appear in the method and in cook mode. Manna looks for a measured ingredient mentioned once in the instructions, like “Stir in the butter.” It skips uncertain matches such as divided ingredients. Matching uses English words and common units, and can miss or misread a reference. The ingredient list, editor and backups keep the original text.
- **Import from a link** by pasting a recipe page's address on the New recipe page, and Manna fills in the form for you to check before saving. It reads the recipe data most recipe sites publish for search engines (schema.org JSON-LD). Some big sites turn away requests that don't come from a browser, and some only add their recipe once the page's scripts run. Connect [Firecrawl](#importing-through-firecrawl) to import those too, or copy them in by hand.
- **Cookbook** lists recipes by section. Tap Search to open the sidebar and find a recipe by title or section. On phones, swipe right to open the sidebar and left to close it. Use the menu beside a section to rename it, change its color marker or delete an empty section.
- **Recent recipes** are at the bottom of the cookbook. If you left cook mode mid-recipe, Resume appears beside the last recipe you opened.
- **Illustrations** come from ten drawings bundled with Manna. Automatic looks for a match in the title first, then the ingredients. When there's no match the page stays text-only. Choose a drawing or select None in the recipe editor.
- **Recipes** with a description, servings, prep and cook times, a source link, ingredients, steps, and notes. The editor gives each ingredient and step its own row. Press Enter for the next ingredient, or paste a whole list to split it into rows.
- **Light and dark themes** follow the device, or you can pick one in Settings. Each device remembers its choice.
- **Backups** are in Settings, where you can export the whole library as JSON or restore a backup to replace everything (ids are kept, so links keep working). Backups from before sections had colors still restore, and their sections take turns through the colors. Backups are limited to 16 MB, which is thousands of typical recipes, and the app refuses a change that would make the library too big to restore.

## Self-hosting

Run the published image with Docker Compose:

```bash
curl -O https://raw.githubusercontent.com/zhamann/manna/main/docker-compose.yml
docker compose up -d
```

Open http://localhost:4321. Images are built for `linux/amd64` and `linux/arm64`.

On an iPhone or iPad, open the app in Safari and choose **Share → Add to Home Screen** to get a Manna icon that opens it.

The app has no accounts, so keep it on a private network or behind a reverse proxy that handles authentication. Serve it over HTTPS if you want cook mode to keep the screen awake.

Importing from a link makes the server fetch the page, so it needs outbound internet access. It only connects to public addresses, so it refuses `localhost`, private networks, and link-local addresses such as cloud metadata services, including through redirects and DNS. That also means it can't import from another app on your own network.

### Importing through Firecrawl

Manna reads most recipe pages itself. For a page it can't, because the site turned it away, the connection dropped, or the recipe only appears once the page's scripts run, it can ask a [Firecrawl](https://github.com/firecrawl/firecrawl) API to load the page in a browser and then read the recipe from what the browser got. Set `FIRECRAWL_API_URL` to turn this on:

- **[Firecrawl Local](https://github.com/firecrawl/firecrawl/tree/main/apps/local)** keeps everything on your own server. Run `firecrawl-local serve` with Chrome or Chromium installed and set `FIRECRAWL_API_URL=http://localhost:3002`. If it runs in another container, start it with `--host 0.0.0.0 --allowed-host <its hostname> --token <secret>`, and set `FIRECRAWL_API_KEY` to the same secret.
- **Firecrawl Cloud** needs no setup on your server, so you only set `FIRECRAWL_API_URL=https://api.firecrawl.dev` and `FIRECRAWL_API_KEY` to your API key. The addresses you import then go to Firecrawl.

Firecrawl applies its own checks to the addresses it connects to, and Firecrawl Local refuses private ones unless it's started with `--allow-private`. When Firecrawl can't get the recipe either, Manna shows the error from its own attempt.

To use another port, change the host side of the mapping in `docker-compose.yml`, e.g. `"8080:4321"` serves the app on port 8080. To reach the app only through a reverse proxy on the same machine, bind it to loopback with `"127.0.0.1:4321:4321"`.

### Data and backups

The database lives in `/data` inside the container, which Compose mounts from the `manna-data` volume, so it survives restarts, upgrades, and recreating the container.

Export a backup from **Settings → Export**, or fetch one from a script:

```bash
curl -o manna-backup.json http://localhost:4321/backup.json
```

To restore, open **Settings → Restore** and pick a backup file. Restoring replaces every section and recipe with the backup's and can't be undone, so export first if you might want the current library back.

### Upgrading

```bash
docker compose pull
docker compose up -d
```

The new container uses the same volume and applies any database migrations when it starts. Export a backup before upgrading, because migrations only move forward. Going back to an older version means starting it with an empty volume and restoring that backup.

## How it compares

[Mealie](https://github.com/mealie-recipes/mealie) and [Tandoor](https://github.com/TandoorRecipes/recipes) are the well-known self-hosted recipe managers, and they do much more than Manna. Choose one of them if you want meal plans, shopping lists, or separate accounts for the people you cook with.

Manna leaves all of that out. It keeps your recipes, finds them quickly, and gets you through cooking them. Choose it if a meal planner is more than you need, or if you want something small to run on an old computer or a Raspberry Pi with a 64-bit system.

## Development

Requires Node 26 and Bun 1.5.

```bash
bun install
bun run dev
```

Open http://localhost:4321.

To run a production build:

```bash
bun run build
node ./dist/server/entry.mjs
```

## Configuration

| Variable            | Default     | Purpose                                                                                             |
| ------------------- | ----------- | --------------------------------------------------------------------------------------------------- |
| `DATA_DIR`          | `./data`    | Folder holding the SQLite database                                                                  |
| `PORT`              | `4321`      | Port the production server listens on                                                               |
| `HOST`              | `localhost` | Interface to bind, or `0.0.0.0` to expose it                                                        |
| `FIRECRAWL_API_URL` | none        | Firecrawl API to [import through](#importing-through-firecrawl) when Manna can't read a page itself |
| `FIRECRAWL_API_KEY` | none        | Bearer token or API key for that Firecrawl API                                                      |

## Releasing

Set `version` in `package.json` and merge that change, then push a matching tag from `main`:

```bash
git tag v1.2.3
git push origin v1.2.3
```

The release workflow runs the CI checks, confirms the tag matches `package.json`, and publishes `ghcr.io/zhamann/manna` as `1.2.3`, `1.2`, and `latest`. A prerelease tag like `v1.3.0-rc.1` is published only under its own version, so `latest` stays on the newest stable release. Once the image is up, it publishes a GitHub release, "Manna v1.2.3", listing the pull requests merged since the last one; prereleases are marked as such.

GitHub creates the package as private on the first release, so make it public in the package settings to let `docker compose pull` work without signing in.

## Author

Built by [Zac Hamann](https://zhamann.com), with a [write-up](https://zhamann.com/projects/manna/) of how it's built. Zac also makes [jethro](https://github.com/zhamann/jethro), which is cron for AI agents, [jericho](https://github.com/zhamann/jericho), which is a Mac menu bar to-do list that coding agents fill in, [goshen](https://github.com/zhamann/goshen), which deploys web apps to your own server, [yehi](https://github.com/zhamann/yehi), which renders video from JSON on the GPU, and [beka](https://github.com/zhamann/beka), which keeps household finances for an AI agent.

## License

[AGPL-3.0](LICENSE)
