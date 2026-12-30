import type { TSESLint } from "@typescript-eslint/utils"

const recommended = {
  "app-compose/composer-group-spacing": "warn",
  "app-compose/composer-methods-order": "warn",
  "app-compose/no-async-shape-callback": "error",
  "app-compose/no-coda-debug": "error",
  "app-compose/no-inline-wire": "warn",
  "app-compose/prefer-static-wire": "error",
  "app-compose/require-compose-meta": "warn",
  "app-compose/task-options-order": "warn",
  "app-compose/wire-options-order": "warn",
} satisfies TSESLint.Linter.RulesRecord

export const ruleset = { recommended }
