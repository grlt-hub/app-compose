import { RuleTester } from "@typescript-eslint/rule-tester"
import { ts } from "@/shared/tag"
import rule from "./composer-group-spacing"

const ruleTester = new RuleTester()

ruleTester.run("composer-group-spacing", rule, {
  valid: [
    {
      name: "single-line chains with repeated methods and a final call",
      code: ts`
        import { compose } from "@app-compose/core"
        compose().meta(meta).step(login).step(fetchUser).link(userIdWire).run()
        compose.concurrent().branch(loadCart).branch(loadSettings).guard()
        const graph = compose().step(login).step(fetchUser).graph()
      `,
    },
    {
      name: "one call per method",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .meta(meta)
          .step(login)
          .link(userIdWire)
          .observe(logger)
          .run()
      `,
    },
    {
      name: "blank lines separate nonconsecutive steps from the link between them",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login)

          .link(userIdWire)

          .step(fetchUser)
      `,
    },
    {
      name: "blank lines between groups and before run",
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
      name: "comments can introduce a group or a step",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login)
          // Load the profile.
          .step(fetchUser)

          // Connect the user ID.
          .link(userIdWire)
      `,
    },
    {
      name: "a blank line between trailing and leading comments separates groups",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(init)
          .step(login) // Start the session.

          // Connect the user ID.
          .link(userIdWire)
      `,
    },
    {
      name: "blank lines can separate related sets of steps within one composition",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login)
          .step(fetchUser)

          .step(loadSettings)
          .step(loadTranslations)

          .link(userIdWire)
      `,
    },
    {
      name: "line breaks inside arguments do not split the chain",
      code: ts`
        import { compose } from "@app-compose/core"
        compose().step(init).step([
          login,
          loadCart,
        ]).link(userIdWire)
      `,
    },
    {
      name: "ignores compose from another package",
      code: ts`
        import { compose as build } from "@app-compose/core"
        import { compose } from "other"
        compose()
          .step(login)
          .step(fetchUser)
          .link(userIdWire)
      `,
    },
  ],
  invalid: [
    {
      name: "adds a blank line before graph",
      code: ts`
        import { compose } from "@app-compose/core"
        const graph = compose()
          .step(login)
          .step(fetchUser)
          .graph()
      `,
      output: ts`
        import { compose } from "@app-compose/core"
        const graph = compose()
          .step(login)
          .step(fetchUser)

          .graph()
      `,
      errors: [{ messageId: "missing", data: { name: "graph" }, line: 5 }],
    },
    {
      name: "separates guard from the last branch on the same line in a multiline chain",
      code: ts`
        import { compose } from "@app-compose/core"
        compose.concurrent()
          .branch(loadCart)
          .branch(loadSettings).guard()
      `,
      output: ts`
        import { compose } from "@app-compose/core"
        compose.concurrent()
          .branch(loadCart)
          .branch(loadSettings)

        .guard()
      `,
      errors: [{ messageId: "missing", data: { name: "guard" }, line: 4 }],
    },
    {
      name: "nonconsecutive steps trigger spacing checks across the chain",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login)
          .link(userIdWire)
          .step(fetchUser)
      `,
      output: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login)

          .link(userIdWire)

          .step(fetchUser)
      `,
      errors: [
        { messageId: "missing", data: { name: "link" }, line: 4 },
        { messageId: "missing", data: { name: "step" }, line: 5 },
      ],
    },
    {
      name: "reports each missing blank line on the new method",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .meta({ name: "app" })
          .step(login)
          .step(fetchUser)
          .link(userIdWire)
          .observe(logger)
          .run()
      `,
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
      errors: [
        { messageId: "missing", data: { name: "step" }, line: 4, column: 4 },
        { messageId: "missing", data: { name: "link" }, line: 6, column: 4 },
        { messageId: "missing", data: { name: "observe" }, line: 7, column: 4 },
        { messageId: "missing", data: { name: "run" }, line: 8, column: 4 },
      ],
    },
    {
      name: "keeps the blank line between steps when adding one before link",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login)

          .step(fetchUser)
          .link(userIdWire)
      `,
      output: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login)

          .step(fetchUser)

          .link(userIdWire)
      `,
      errors: [{ messageId: "missing", data: { name: "link" }, line: 6 }],
    },
    {
      name: "renamed concurrent factory",
      code: ts`
        import { compose as build } from "@app-compose/core"
        build.concurrent()
          .meta(meta)
          .branch(login)

          .branch(loadCart)
      `,
      output: ts`
        import { compose as build } from "@app-compose/core"
        build.concurrent()
          .meta(meta)

          .branch(login)

          .branch(loadCart)
      `,
      errors: [{ messageId: "missing", data: { name: "branch" }, line: 4 }],
    },
    {
      name: "checks both the outer chain and its concurrent step",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(init)
          .step(
            compose.concurrent()
              .branch(login)
              .branch(loadCart)
              .observe(logger)
          )
          .link(userIdWire)
      `,
      output: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(init)
          .step(
            compose.concurrent()
              .branch(login)
              .branch(loadCart)

              .observe(logger)
          )

          .link(userIdWire)
      `,
      errors: [
        { messageId: "missing", data: { name: "observe" }, line: 8 },
        { messageId: "missing", data: { name: "link" }, line: 10 },
      ],
    },
    {
      name: "consecutive steps in a nested composition only activate its own chain",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(
            compose()
              .step(login)
              .step(fetchUser)
              .observe(logger)
          )
          .link(userIdWire)
      `,
      output: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(
            compose()
              .step(login)
              .step(fetchUser)

              .observe(logger)
          )
          .link(userIdWire)
      `,
      errors: [{ messageId: "missing", data: { name: "observe" }, line: 7 }],
    },
    {
      name: "inserts a blank line between trailing and leading comments",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login) // Start the session.
          // Connect the user ID.
          .link(userIdWire)
          .link(accountWire)
      `,
      output: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login) // Start the session.

          // Connect the user ID.
          .link(userIdWire)
          .link(accountWire)
      `,
      errors: [{ messageId: "missing", data: { name: "link" }, line: 5 }],
    },
    {
      name: "blank lines inside a block comment do not separate groups",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login)
          /* Connect the user ID.

             Use the active session. */
          .link(userIdWire)
          .link(accountWire)
      `,
      output: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login)

          /* Connect the user ID.

             Use the active session. */
          .link(userIdWire)
          .link(accountWire)
      `,
      errors: [{ messageId: "missing", data: { name: "link" }, line: 7 }],
    },
    {
      name: "two groups on the same line in a multiline chain",
      code: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login).step(fetchUser).link(userIdWire)
      `,
      output: ts`
        import { compose } from "@app-compose/core"
        compose()
          .step(login).step(fetchUser)

        .link(userIdWire)
      `,
      errors: [{ messageId: "missing", data: { name: "link" }, line: 3 }],
    },
    {
      name: "a later line break makes the whole chain multiline",
      code: ts`
        import { compose } from "@app-compose/core"
        compose().step(login).step(fetchUser).link(userIdWire)

          .observe(logger)
      `,
      output: ts`
        import { compose } from "@app-compose/core"
        compose().step(login).step(fetchUser)

        .link(userIdWire)

          .observe(logger)
      `,
      errors: [{ messageId: "missing", data: { name: "link" }, line: 2 }],
    },
  ],
})
