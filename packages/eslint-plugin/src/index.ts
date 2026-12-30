import type { TSESLint } from "@typescript-eslint/utils"
import { name, version } from "../package.json"
import composerGroupSpacing from "./rules/composer-group-spacing/composer-group-spacing"
import composerMethodsOrder from "./rules/composer-methods-order/composer-methods-order"
import noAsyncShapeCallback from "./rules/no-async-shape-callback/no-async-shape-callback"
import noCodaDebug from "./rules/no-coda-debug/no-coda-debug"
import noInlineWire from "./rules/no-inline-wire/no-inline-wire"
import noScopeGet from "./rules/no-scope-get/no-scope-get"
import preferStaticWire from "./rules/prefer-static-wire/prefer-static-wire"
import requireComposeMeta from "./rules/require-compose-meta/require-compose-meta"
import taskOptionsOrder from "./rules/task-options-order/task-options-order"
import wireOptionsOrder from "./rules/wire-options-order/wire-options-order"
import { ruleset } from "./ruleset"

const base = {
  meta: { name, version, namespace: "app-compose" },
  rules: {
    "composer-group-spacing": composerGroupSpacing,
    "composer-methods-order": composerMethodsOrder,
    "no-async-shape-callback": noAsyncShapeCallback,
    "no-coda-debug": noCodaDebug,
    "no-inline-wire": noInlineWire,
    "no-scope-get": noScopeGet,
    "prefer-static-wire": preferStaticWire,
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
