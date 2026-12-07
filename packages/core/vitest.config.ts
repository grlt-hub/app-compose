import { defineConfig } from "vitest/config"

const DIST = `${import.meta.dirname}/dist`

export default defineConfig({
  test: {
    typecheck: { enabled: true, checker: "tsgo" },
  },

  resolve: {
    alias: { "@app-compose/core": `${DIST}/index.js` },
    tsconfigPaths: true,
  },
})
