# @app-compose/eslint-plugin

ESLint plugin that enforces [App Compose](https://app-compose.dev) conventions in TypeScript code.

[![npm version](https://img.shields.io/npm/v/%40app-compose%2Feslint-plugin?color=orange)](https://www.npmjs.com/package/@app-compose/eslint-plugin)
![npm license](https://img.shields.io/npm/l/%40app-compose%2Feslint-plugin?color=blue)
[![npm provenance](https://img.shields.io/badge/provenance-yes-brightgreen?logo=npm)](https://www.npmjs.com/package/@app-compose/eslint-plugin)

[Docs](https://app-compose.dev/learn/linting/) | [App Compose](https://app-compose.dev)

## Installation

```bash
npm install --save-dev --save-exact @app-compose/eslint-plugin
```

Requires ESLint 9+ and TypeScript 5+.

## Usage

Add the recommended preset to your flat config:

```js
import appCompose from "@app-compose/eslint-plugin"
import tseslint from "typescript-eslint"

export default tseslint.config(appCompose.configs.recommended)
```

Or wire the plugin manually:

```js
{
  plugins: { "app-compose": appCompose },
  rules: {
    "app-compose/task-options-order": "warn",
  },
}
```

## Rules

- ⚠️ — set to `warn` in the `recommended` config
- ❗ — set to `error` in the `recommended` config
- 🔧 — ESLint can apply the fix with `--fix`.
- 💡 — can suggest a fix in your editor. ESLint won't apply it with `--fix`.

| Name                                                                                      | Description                                       | ⚠️  | ❗  | Fix |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------- | --- | --- | --- |
| [composer-group-spacing](https://app-compose.dev/learn/linting/#composer-group-spacing)   | Separate method groups with a blank line          | ⚠️  |     | 🔧  |
| [composer-methods-order](https://app-compose.dev/learn/linting/#composer-methods-order)   | Enforce method order in composition chains        | ⚠️  |     | 💡  |
| [no-async-shape-callback](https://app-compose.dev/learn/linting/#no-async-shape-callback) | Disallow async callbacks in `shape()`             |     | ❗  |     |
| [no-coda-debug](https://app-compose.dev/learn/linting/#no-coda-debug)                     | Disallow `debug()` calls from `@app-compose/coda` |     | ❗  |     |
| [no-inline-wire](https://app-compose.dev/learn/linting/#no-inline-wire)                   | Disallow passing `wire()` directly to `.link()`   | ⚠️  |     |     |
| [no-scope-get](https://app-compose.dev/learn/linting/#no-scope-get)                       | Disallow `scope.get()` calls                      |     |     |     |
| [prefer-static-wire](https://app-compose.dev/learn/linting/#prefer-static-wire)           | Disallow `wire()` calls inside functions          |     | ❗  |     |
| [require-compose-meta](https://app-compose.dev/learn/linting/#require-compose-meta)       | Require a `.meta()` call on each composition      | ⚠️  |     |     |
| [task-options-order](https://app-compose.dev/learn/linting/#task-options-order)           | Enforce option order in `createTask()`            | ⚠️  |     | 💡  |
| [wire-options-order](https://app-compose.dev/learn/linting/#wire-options-order)           | Require `source` before `target` in `wire()`      | ⚠️  |     | 💡  |
