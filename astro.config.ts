import node from "@astrojs/node"
import react from "@astrojs/react"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig, envField, fontProviders } from "astro/config"

import { BACKUP_SIZE_LIMIT } from "./src/server/limits.ts"

const fontsourceLatinExtUnicodeRange: [string, ...string[]] = [
  "U+0100-02BA",
  "U+02BD-02C5",
  "U+02C7-02CC",
  "U+02CE-02D7",
  "U+02DD-02FF",
  "U+0304",
  "U+0308",
  "U+0329",
  "U+1D00-1DBF",
  "U+1E00-1E9F",
  "U+1EF2-1EFF",
  "U+2020",
  "U+20A0-20AB",
  "U+20AD-20C0",
  "U+2113",
  "U+2C60-2C7F",
  "U+A720-A7FF",
]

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
  fonts: [
    {
      name: "Instrument Sans",
      cssVariable: "--font-instrument-sans",
      provider: fontProviders.local(),
      display: "optional",
      fallbacks: ["sans-serif"],
      options: {
        variants: [
          {
            src: [
              "@fontsource-variable/instrument-sans/files/instrument-sans-latin-wdth-normal.woff2",
            ],
            weight: "400 700",
            style: "normal",
            stretch: "75% 100%",
          },
        ],
      },
    },
    {
      name: "Instrument Sans Extended",
      cssVariable: "--font-instrument-sans-extended",
      provider: fontProviders.local(),
      display: "optional",
      fallbacks: [],
      options: {
        variants: [
          {
            src: [
              "@fontsource-variable/instrument-sans/files/instrument-sans-latin-ext-wdth-normal.woff2",
            ],
            weight: "400 700",
            style: "normal",
            stretch: "75% 100%",
            unicodeRange: fontsourceLatinExtUnicodeRange,
          },
        ],
      },
    },
  ],
  vite: {
    plugins: [tailwindcss()],
  },
})
