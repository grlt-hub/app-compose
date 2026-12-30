import { RuleTester } from "@typescript-eslint/rule-tester"
import { ts } from "@/shared/tag"
import rule from "./no-inline-wire"

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      projectService: { allowDefaultProject: ["*.ts*"] },
      tsconfigRootDir: import.meta.dirname,
    },
  },
})

ruleTester.run("no-inline-wire", rule, {
  valid: [
    {
      name: "links a named Wire",
      code: ts`
        import { compose, wire } from "@app-compose/core"

        const userWire = wire({ source: loadUser.result, target: userContext })
        compose().step(loadUser).step(showUser).link(userWire)
      `,
    },
    {
      name: "ignores wire from another module",
      code: ts`
        import { compose, wire as connect } from "@app-compose/core"
        import { wire } from "./wiring"

        const userWire = connect({ source: loadUser.result, target: userContext })
        compose().step(showUser).link(userWire).link(wire(settings))
      `,
    },
    {
      name: "ignores link on another object",
      code: ts`
        import { type Wire, wire } from "@app-compose/core"

        declare const registry: { link: (entry: Wire) => void }
        registry.link(wire({ source: loadUser.result, target: userContext }))
      `,
    },
  ],
  invalid: [
    {
      name: "reports a Wire passed directly to link",
      code: ts`
        import { compose, wire } from "@app-compose/core"

        compose()
          .step(loadUser)
          .step(showUser)
          .link(wire({ source: loadUser.result, target: userContext }))
      `,
      errors: [{ messageId: "inlineWire", line: 6, column: 9, endColumn: 13, suggestions: null }],
      output: null,
    },
    {
      name: "reports aliased calls in a concurrent composition",
      code: ts`
        import { compose as build, literal, wire as connect } from "@app-compose/core"

        build.concurrent()
          .branch(loadProfile)
          .branch(loadOrders)
          .link(connect({ source: literal("/api"), target: apiUrl }))
      `,
      errors: [{ messageId: "inlineWire", line: 6 }],
    },
    {
      name: "reports each inline Wire on a preset",
      code: ts`
        import { compose, literal, wire } from "@app-compose/core"

        const preset = compose().step(loadDashboard)
        preset
          .link(wire({ source: literal("/api"), target: apiUrl }))
          .link(wire({ source: literal("dashboard"), target: page }))
      `,
      errors: [
        { messageId: "inlineWire", line: 5 },
        { messageId: "inlineWire", line: 6 },
      ],
    },
    {
      name: "reports an inline Wire inside a preset factory",
      code: ts`
        import { compose, type Spot, wire } from "@app-compose/core"

        const createPreset = (source: Spot<User>) =>
          compose().step(showUser).link(wire({ source, target: userContext }))
      `,
      errors: [{ messageId: "inlineWire", line: 4 }],
    },
  ],
})
