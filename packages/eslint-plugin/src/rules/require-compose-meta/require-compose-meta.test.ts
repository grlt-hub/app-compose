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
      name: "a constant key calls meta through a renamed import",
      code: ts`
        import { compose as build } from "@app-compose/core"
        const key = "meta"
        build().step(task)[key]({})
      `,
    },
    {
      name: "function methods do not start a composition chain",
      code: ts`
        import { compose } from "@app-compose/core"
        compose.bind(null)
        compose.toString()
      `,
    },
    {
      name: "meta after a computed method call",
      code: ts`
        import { compose } from "@app-compose/core"
        const method = "step"
        compose()[method](task).meta({ name: "app" })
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
      name: "scope and import source distinguish unrelated functions",
      code: ts`
        import { compose } from "@app-compose/core"
        import { compose as other } from "other-library"
        function run(compose) { compose().step(task) }
        other.concurrent()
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
      name: "each unmarked factory reports even when the import comes later",
      code: ts`
        function build() { return app().step(app.concurrent()) }
        import { compose as app } from "@app-compose/core"
      `,
      errors: [
        { messageId: "missingMeta", column: 27 },
        { messageId: "missingMeta", column: 38 },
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
