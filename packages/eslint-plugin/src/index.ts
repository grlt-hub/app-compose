import type { TSESLint } from "@typescript-eslint/utils"
import { name, version } from "../package.json"
import noAsyncShapeCallback from "./rules/no-async-shape-callback/no-async-shape-callback"
import noCodaDebug from "./rules/no-coda-debug/no-coda-debug"
import noScopeGet from "./rules/no-scope-get/no-scope-get"
import requireComposeMeta from "./rules/require-compose-meta/require-compose-meta"
import taskOptionsOrder from "./rules/task-options-order/task-options-order"
import wireOptionsOrder from "./rules/wire-options-order/wire-options-order"
import { ruleset } from "./ruleset"

const base = {
  meta: { name, version, namespace: "app-compose" },
  rules: {
    "no-async-shape-callback": noAsyncShapeCallback,
    "no-coda-debug": noCodaDebug,
    "no-scope-get": noScopeGet,
    "require-compose-meta": requireComposeMeta,
    "task-options-order": taskOptionsOrder,
    "wire-options-order": wireOptionsOrder,
  },
}

const configs = {
  recommended: { plugins: { "app-compose": base as TSESLint.FlatConfig.Plugin }, rules: ruleset.recommended },
}

const plugin = base as typeof base & { configs: typeof configs }

plugin.configs = configs

export default plugin
