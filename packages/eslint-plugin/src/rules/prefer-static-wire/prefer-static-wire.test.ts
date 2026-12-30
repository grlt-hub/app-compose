import { RuleTester } from "@typescript-eslint/rule-tester"
import { ts } from "@/shared/tag"
import rule from "./prefer-static-wire"

const ruleTester = new RuleTester()

ruleTester.run("prefer-static-wire", rule, {
  valid: [
    {
      name: "links an existing Wire inside a function",
      code: ts`
        import { compose, wire } from "@app-compose/core"

        const userWire = wire({ source: loadUser.result, target: userContext })
        const createPreset = () => compose().step(showUser).link(userWire)
      `,
    },
    {
      name: "allows an inline Wire outside functions",
      code: ts`
        import { compose, wire } from "@app-compose/core"

        compose().step(loadUser).step(showUser).link(wire({ source: loadUser.result, target: userContext }))
      `,
    },
    {
      name: "ignores wire from another package",
      code: ts`
        import { wire as connect } from "@app-compose/core"
        import { wire } from "other"

        const userWire = connect({ source: loadUser.result, target: userContext })
        const setup = () => wire(config)
      `,
    },
    {
      name: "ignores a parameter that shadows the import",
      code: ts`
        import { wire } from "@app-compose/core"

        const userWire = wire({ source: loadUser.result, target: userContext })
        const setup = (wire: () => void) => wire()
      `,
    },
  ],
  invalid: [
    {
      name: "reports a Wire created in a preset factory without parameters",
      code: ts`
        import { compose, wire } from "@app-compose/core"

        function createPreset() {
          const userWire = wire({ source: loadUser.result, target: userContext })
          return compose().step(showUser).link(userWire)
        }
      `,
      errors: [{ messageId: "dynamicWire", line: 4, column: 20, endColumn: 24, suggestions: null }],
      output: null,
    },
    {
      name: "reports an inline Wire in a preset factory",
      code: ts`
        import { compose, type Spot, wire } from "@app-compose/core"

        const createPreset = (source: Spot<User>) =>
          compose().step(showUser).link(wire({ source, target: userContext }))
      `,
      errors: [{ messageId: "dynamicWire", line: 4 }],
    },
    {
      name: "reports an aliased call in a Wire factory",
      code: ts`
        import { type Spot, wire as connect } from "@app-compose/core"

        const createUserWire = (source: Spot<User>) => connect({ source, target: userContext })
      `,
      errors: [{ messageId: "dynamicWire", line: 3 }],
    },
    {
      name: "reports a Wire created in a map callback",
      code: ts`
        import { wire } from "@app-compose/core"

        const userIdWires = [profile.userId, orders.userId].map((target) =>
          wire({ source: loadUser.result.id, target }),
        )
      `,
      errors: [{ messageId: "dynamicWire", line: 4 }],
    },
  ],
})
