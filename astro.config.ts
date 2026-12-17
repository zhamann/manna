import node from "@astrojs/node"
import react from "@astrojs/react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig, envField } from "astro/config"

import { BACKUP_SIZE_LIMIT } from "./src/server/limits.ts"

export default defineConfig({
  output: "server",
  adapter: node({ mode: "standalone" }),
  integrations: [react()],
  env: {
    schema: {
      DATA_DIR: envField.string({
        context: "server",
        access: "secret",
        default: "data",
      }),
      FIRECRAWL_API_URL: envField.string({
        context: "server",
        access: "secret",
        optional: true,
        url: true,
      }),
      FIRECRAWL_API_KEY: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
    },
  },
  security: {
    actionBodySizeLimit: BACKUP_SIZE_LIMIT,
  },
  vite: {
    plugins: [tailwindcss()],
  },
})
