import { RuleTester } from "@typescript-eslint/rule-tester"
import { ts } from "@/shared/tag"
import rule from "./require-compose-meta"

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      projectService: { allowDefaultProject: ["*.ts*"] },
      tsconfigRootDir: import.meta.dirname,
    },
  },
})

ruleTester.run("require-compose-meta", rule, {
  valid: [
    {
      name: "meta before the first step through a renamed import",
      code: ts`
        import { compose as build } from "@app-compose/core"
        build().meta({ name: "app" }).step(task).run()
      `,
    },
    {
      name: "meta between two steps",
      code: ts`
        import { compose } from "@app-compose/core"
        compose().step(first).meta({ name: "app" }).step(second)
      `,
    },
    {
      name: "meta before link",
      code: ts`
        import { compose } from "@app-compose/core"
        compose().meta({ name: "app" }).step(user).link(wiring)
      `,
    },
    {
      name: "meta after link",
      code: ts`
        import { compose } from "@app-compose/core"
        compose().step(user).link(wiring).meta({ name: "app" })
      `,
    },
    {
      name: "each nested chain calls meta in any position",
      code: ts`
        import { compose as build } from "@app-compose/core"
        build().step([build().meta({}), build.concurrent().branch(task).meta(meta)]).observe(observer).meta(meta).run()
      `,
    },
    {
      name: "compose from another package",
      code: ts`
        import { compose as build } from "@app-compose/core"
        import { compose } from "other-library"
        compose().step(task)
        compose.concurrent()
      `,
    },
    {
      name: "meta can be the last call on a flat chain",
      code: ts`
        import { compose } from "@app-compose/core"
        compose().step(first).step(second).meta(meta)
      `,
    },
    {
      name: "local aliases and destructured factories are outside the rule",
      code: ts`
        import { compose } from "@app-compose/core"
        const build = compose
        const { concurrent: parallel } = build
        build().step(parallel())
      `,
    },
  ],
  invalid: [
    {
      name: "link without meta",
      code: ts`
        import { compose } from "@app-compose/core"
        compose().step(user).link(wiring)
      `,
      errors: [{ messageId: "missingMeta", line: 2, column: 1, endColumn: 10 }],
    },
    {
      name: "outer meta does not cover a nested concurrent composition",
      code: ts`
        import { compose as build } from "@app-compose/core"
        build().step(build.concurrent().branch(task)).meta(meta)
      `,
      errors: [{ messageId: "missingMeta", line: 2, column: 14, endColumn: 32 }],
    },
    {
      name: "a meta call in an argument belongs to another object",
      code: ts`
        import { compose } from "@app-compose/core"
        compose().step(other.meta({}))
      `,
      errors: [{ messageId: "missingMeta", line: 2, column: 1 }],
    },
    {
      name: "only the middle composition lacks meta",
      code: ts`
        import { compose } from "@app-compose/core"
        compose().step(compose().step(compose().meta(meta))).meta(meta)
      `,
      errors: [{ messageId: "missingMeta", line: 2, column: 16 }],
    },
    {
      name: "only the nested composition lacks meta",
      code: ts`
        import { compose } from "@app-compose/core"
        compose().step([compose().step(task)]).meta(meta)
      `,
      errors: [{ messageId: "missingMeta", line: 2, column: 17 }],
      output: null,
    },
    {
      name: "a nested composition cannot supply the outer meta",
      code: ts`
        import { compose } from "@app-compose/core"
        compose.concurrent().branch(compose().meta(meta)).run()
      `,
      errors: [{ messageId: "missingMeta", line: 2, column: 1 }],
    },
    {
      name: "both calls through a renamed import lack meta",
      code: ts`
        import { compose as app } from "@app-compose/core"
        app().step(app.concurrent())
      `,
      errors: [
        { messageId: "missingMeta", column: 1 },
        { messageId: "missingMeta", column: 12 },
      ],
    },
    {
      name: "a later variable use and a property read do not call meta on the factory expression",
      code: ts`
        import { compose } from "@app-compose/core"
        const base = compose()
        base.meta(meta)
        compose().meta
      `,
      errors: [
        { messageId: "missingMeta", line: 2 },
        { messageId: "missingMeta", line: 4 },
      ],
    },
  ],
})
