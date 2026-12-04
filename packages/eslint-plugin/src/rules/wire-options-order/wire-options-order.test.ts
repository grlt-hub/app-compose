import { RuleTester } from "@typescript-eslint/rule-tester"
import { ts } from "@/shared/tag"
import rule from "./wire-options-order"

const ruleTester = new RuleTester()

ruleTester.run("wire-options-order", rule, {
  valid: [
    {
      name: "correct order without a mapper",
      code: ts`
        import { createWire, literal, tag } from "@app-compose/core"

        const target = tag<string>("apiUrl")
        createWire({ meta: { name: "apiUrl" }, source: literal("url"), target })
      `,
    },
    {
      name: "correct order with a mapper",
      code: ts`
        import { createWire, literal, tag } from "@app-compose/core"

        const target = tag<string>("apiUrl")
        createWire({ meta: { name: "apiUrl" }, source: literal("url"), map: (url) => url.trim(), target })
      `,
    },
    {
      name: "argument is a factory call, not an object literal",
      code: ts`
        import { createWire, literal, tag } from "@app-compose/core"

        const target = tag<string>("apiUrl")
        const buildWire = <T>(options: T) => options
        createWire(buildWire({ target, source: literal("url"), meta: { name: "apiUrl" } }))
      `,
    },
    {
      name: "spread options",
      code: ts`
        import { createWire, literal, tag } from "@app-compose/core"

        const target = tag<string>("apiUrl")
        const options = { meta: { name: "apiUrl" } }
        createWire({ ...options, target, source: literal("url") })
      `,
    },
    {
      name: "computed option key",
      code: ts`
        import { createWire, literal, tag } from "@app-compose/core"

        const key = "target"
        createWire({ [key]: tag<string>("apiUrl"), source: literal("url"), meta: { name: "apiUrl" } })
      `,
    },
  ],
  invalid: [
    {
      name: "suggests reordering shorthand options without a mapper",
      code: ts`
        import { createWire, literal, tag } from "@app-compose/core"

        const meta = { name: "apiUrl" }
        const source = literal("url")
        const target = tag<string>("apiUrl")

        createWire({ target, source, meta })
      `,
      output: null,
      errors: [
        {
          messageId: "invalidOrder",
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { createWire, literal, tag } from "@app-compose/core"

                const meta = { name: "apiUrl" }
                const source = literal("url")
                const target = tag<string>("apiUrl")

                createWire({ meta, source, target })
              `,
            },
          ],
        },
      ],
    },
    {
      name: "moves the mapper before the target and preserves property text",
      code: ts`
        import { createWire, literal, tag } from "@app-compose/core"

        const meta = { name: "apiUrl" }
        const target = tag<string>("apiUrl")
        const map = (url: string) => url.trim()
        createWire({ meta, target, source: literal("url"), map })
      `,
      errors: [
        {
          messageId: "invalidOrder",
          data: {
            correctOrder: "meta -> source -> map -> target",
            currentOrder: "meta -> target -> source -> map",
          },
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { createWire, literal, tag } from "@app-compose/core"

                const meta = { name: "apiUrl" }
                const target = tag<string>("apiUrl")
                const map = (url: string) => url.trim()
                createWire({ meta, source: literal("url"), map, target })
              `,
            },
          ],
        },
      ],
    },
    {
      name: "moves a mapper method and preserves the trailing comma",
      code: ts`
        import { createWire, literal, tag } from "@app-compose/core"

        const target = tag<string>("apiUrl")
        createWire({
          meta: { name: "apiUrl" },
          source: literal("url"),
          target,
          map(url: string) {
            return url.trim()
          },
        })
      `,
      errors: [
        {
          messageId: "invalidOrder",
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { createWire, literal, tag } from "@app-compose/core"

                const target = tag<string>("apiUrl")
                createWire({
                  meta: { name: "apiUrl" },
                  source: literal("url"),
                  map(url: string) {
                    return url.trim()
                  },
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
        import { createWire, literal, tag } from "@app-compose/core"

        const target = tag<string>("apiUrl")
        createWire({ meta: { name: "apiUrl" }, trace: true, source: literal("url"), target, debug: false })
      `,
      errors: [
        {
          messageId: "invalidOrder",
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { createWire, literal, tag } from "@app-compose/core"

                const target = tag<string>("apiUrl")
                createWire({ meta: { name: "apiUrl" }, source: literal("url"), target, trace: true, debug: false })
              `,
            },
          ],
        },
      ],
    },
    {
      name: "reports without suggesting when the options object contains a comment",
      code: ts`
        import { createWire, literal, tag } from "@app-compose/core"

        const target = tag<string>("apiUrl")
        createWire({
          meta: { name: "apiUrl" },
          // Keep this with the target.
          target,
          source: literal("url"),
        })
        createWire({ meta: { name: "apiUrl" }, target, source: /* input */ literal("url") })
      `,
      errors: [
        { messageId: "invalidOrder", suggestions: null },
        { messageId: "invalidOrder", suggestions: null },
      ],
    },
  ],
})
