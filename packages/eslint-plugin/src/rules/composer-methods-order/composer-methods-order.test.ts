import { RuleTester } from "@typescript-eslint/rule-tester"
import { ts } from "@/shared/tag"
import rule from "./composer-methods-order"

const ruleTester = new RuleTester()

ruleTester.run("composer-methods-order", rule, {
  valid: [
    {
      name: "allows repeated steps and links in order",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .meta({ name: "app" })

          .step(login)
          .step(fetchUser)

          .link(userIdWire)
          .link(accountWire)

          .observe(logger)

          .run()
      `,
    },
    {
      name: "allows omitted groups in sequential and concurrent compositions",
      code: ts`
        import { compose } from "@app-compose/core"
        const graph = compose().step(login).link(userIdWire).graph()
        compose.concurrent().branch(loadCart).branch(loadSettings).observe(logger).guard()
      `,
    },
    {
      name: "ignores compose from another package",
      code: ts`
        import { compose as build } from "@app-compose/core"
        import { compose } from "other"
        compose().observe(logger).step(login)
      `,
    },
  ],
  invalid: [
    {
      name: "suggests one change for the whole chain and keeps steps in their original order",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login)
          .meta({ name: "app" })
          .observe(logger)
          .link(userIdWire)
          .step(fetchUser)
          .run()
      `,
      output: null,
      errors: [
        {
          messageId: "invalidOrder",
          data: { correctOrder: "meta -> step -> link -> observe" },
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { compose } from "@app-compose/core"
                compose()
                  .meta({ name: "app" })
                  .step(login)
                  .step(fetchUser)
                  .link(userIdWire)
                  .observe(logger)
                  .run()
              `,
            },
          ],
        },
      ],
    },
    {
      name: "checks a single-line chain with one call per method",
      code: ts`
        import { compose } from "@app-compose/core"
        compose().link(userIdWire).step(fetchUser)
      `,
      errors: [
        {
          messageId: "invalidOrder",
          data: { correctOrder: "step -> link" },
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { compose } from "@app-compose/core"
                compose().step(fetchUser).link(userIdWire)
              `,
            },
          ],
        },
      ],
    },
    {
      name: "checks a nested concurrent chain through an aliased import",
      code: ts`
        import { compose as build } from "@app-compose/core"
        build()
          .step(login)
          .step(build.concurrent().observe(logger).branch(loadCart).branch(loadSettings))
          .link(userIdWire)
      `,
      errors: [
        {
          messageId: "invalidOrder",
          data: { correctOrder: "branch -> observe" },
          line: 4,
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { compose as build } from "@app-compose/core"
                build()
                  .step(login)
                  .step(build.concurrent().branch(loadCart).branch(loadSettings).observe(logger))
                  .link(userIdWire)
              `,
            },
          ],
        },
      ],
    },
    {
      name: "reports without suggesting when the chain contains a comment",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login)
          // Pass the user ID from login to fetchUser.
          .link(userIdWire)
          .step(fetchUser)
      `,
      errors: [{ messageId: "invalidOrder", suggestions: null }],
    },
  ],
})
