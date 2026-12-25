import { RuleTester } from "@typescript-eslint/rule-tester"
import { ts } from "@/shared/tag"
import rule from "./wire-options-order"

const ruleTester = new RuleTester()

ruleTester.run("wire-options-order", rule, {
  valid: [
    {
      name: "correct order",
      code: ts`
        import { wire, literal, spot } from "@app-compose/core"

        const target = spot<string>("apiUrl")
        wire({ source: literal("url"), target })
      `,
    },
    {
      name: "correct order with a shaped source",
      code: ts`
        import { wire, literal, shape, spot } from "@app-compose/core"

        const target = spot<string>("apiUrl")
        wire({ source: shape(literal("url"), (url) => url.trim()), target })
      `,
    },
    {
      name: "argument is a factory call, not an object literal",
      code: ts`
        import { wire, literal, spot } from "@app-compose/core"

        const target = spot<string>("apiUrl")
        const buildWire = <T>(options: T) => options
        wire(buildWire({ target, source: literal("url") }))
      `,
    },
    {
      name: "spread options",
      code: ts`
        import { wire, literal, spot } from "@app-compose/core"

        const target = spot<string>("apiUrl")
        const options = {}
        wire({ ...options, target, source: literal("url") })
      `,
    },
    {
      name: "computed option key",
      code: ts`
        import { wire, literal, spot } from "@app-compose/core"

        const key = "target"
        wire({ [key]: spot<string>("apiUrl"), source: literal("url") })
      `,
    },
    {
      name: "ignores wire from another package",
      code: ts`
        import { wire } from "other"

        wire({ target, source })
      `,
    },
  ],
  invalid: [
    {
      name: "suggests reordering shorthand options",
      code: ts`
        import { wire, literal, spot } from "@app-compose/core"

        const source = literal("url")
        const target = spot<string>("apiUrl")

        wire({ target, source })
      `,
      output: null,
      errors: [
        {
          messageId: "invalidOrder",
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { wire, literal, spot } from "@app-compose/core"

                const source = literal("url")
                const target = spot<string>("apiUrl")

                wire({ source, target })
              `,
            },
          ],
        },
      ],
    },
    {
      name: "checks an aliased wire import",
      code: ts`
        import { wire as connect, literal, spot } from "@app-compose/core"

        const target = spot<string>("apiUrl")
        connect({ target, source: literal("url") })
      `,
      errors: [
        {
          messageId: "invalidOrder",
          data: {
            correctOrder: "source -> target",
            currentOrder: "target -> source",
          },
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { wire as connect, literal, spot } from "@app-compose/core"

                const target = spot<string>("apiUrl")
                connect({ source: literal("url"), target })
              `,
            },
          ],
        },
      ],
    },
    {
      name: "preserves the trailing comma",
      code: ts`
        import { wire, literal, spot } from "@app-compose/core"

        const target = spot<string>("apiUrl")
        wire({
          target,
          source: literal("url"),
        })
      `,
      errors: [
        {
          messageId: "invalidOrder",
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { wire, literal, spot } from "@app-compose/core"

                const target = spot<string>("apiUrl")
                wire({
                  source: literal("url"),
                  target,
                })
              `,
            },
          ],
        },
      ],
    },
    {
      name: "places extra options after known options in their original order",
      code: ts`
        import { wire, literal, spot } from "@app-compose/core"

        const target = spot<string>("apiUrl")
        wire({ trace: true, source: literal("url"), target, debug: false })
      `,
      errors: [
        {
          messageId: "invalidOrder",
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { wire, literal, spot } from "@app-compose/core"

                const target = spot<string>("apiUrl")
                wire({ source: literal("url"), target, trace: true, debug: false })
              `,
            },
          ],
        },
      ],
    },
    {
      name: "reports without suggesting when the options object contains a comment",
      code: ts`
        import { wire, literal, spot } from "@app-compose/core"

        const target = spot<string>("apiUrl")
        wire({
          // Keep this with the target.
          target,
          source: literal("url"),
        })
        wire({ target, source: /* input */ literal("url") })
      `,
      errors: [
        { messageId: "invalidOrder", suggestions: null },
        { messageId: "invalidOrder", suggestions: null },
      ],
    },
  ],
})
