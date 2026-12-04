import { RuleTester } from "@typescript-eslint/rule-tester"
import { ts } from "@/shared/tag"
import rule from "./task-options-order"

const ruleTester = new RuleTester()

ruleTester.run("task-options-order", rule, {
  valid: [
    {
      name: "orders task options and leaves metadata opaque",
      code: ts`
        import { createTask, literal } from "@app-compose/core"

        createTask({
          meta: { owner: "accounts", name: "load" },
          run: { context: literal(0), fn: (value) => value + 1 },
          enabled: { context: literal(true), fn: (value) => value },
        })
      `,
    },
    {
      name: "accepts shorthand groups",
      code: ts`
        import { createTask } from "@app-compose/core"

        const run = { fn: () => 1 }
        const enabled = { fn: () => true }
        createTask({ meta: { name: "load" }, run, enabled })
      `,
    },
    {
      name: "ignores an object passed to a config factory",
      code: ts`
        import { createTask } from "@app-compose/core"

        const options = <T>(value: T) => value
        createTask(options({ run: { fn: () => 1 }, meta: { name: "load" } }))
      `,
    },
    {
      name: "ignores spreads between top-level options",
      code: ts`
        import { createTask } from "@app-compose/core"

        const options = {}
        createTask({ run: { fn: () => 1 }, ...options, meta: { name: "load" } })
      `,
    },
  ],
  invalid: [
    {
      name: "suggests reordering top-level options and callback options together",
      code: ts`
        import { createTask as task, literal } from "@app-compose/core"

        task({
          enabled: { fn: (value) => value, context: literal(true) },
          run: { fn: (value) => value + 1, context: literal(0) },
          meta: { owner: "accounts", name: "load" },
        })
      `,
      output: null,
      errors: [
        {
          messageId: "invalidOrder",
          data: {
            correctOrder: "meta -> run.context -> run.fn -> enabled.context -> enabled.fn",
            currentOrder: "enabled.fn -> enabled.context -> run.fn -> run.context -> meta",
          },
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { createTask as task, literal } from "@app-compose/core"

                task({
                  meta: { owner: "accounts", name: "load" },
                  run: { context: literal(0), fn: (value) => value + 1 },
                  enabled: { context: literal(true), fn: (value) => value },
                })
              `,
            },
          ],
        },
      ],
    },
    {
      name: "suggests reordering a multiline callback group on its own",
      code: ts`
        import { createTask, literal } from "@app-compose/core"

        createTask({
          meta: { name: "load" },
          run: {
            fn: (value) => value + 1,
            context: literal(0),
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
                import { createTask, literal } from "@app-compose/core"

                createTask({
                  meta: { name: "load" },
                  run: {
                    context: literal(0),
                    fn: (value) => value + 1,
                  },
                })
              `,
            },
          ],
        },
      ],
    },
    {
      name: "preserves shorthand and leading and trailing spreads",
      code: ts`
        import { createTask } from "@app-compose/core"

        const defaults = {}
        const overrides = {}
        const run = { fn: () => 1 }
        createTask({ ...defaults, run, meta: { name: "load" }, ...overrides })
      `,
      errors: [
        {
          messageId: "invalidOrder",
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { createTask } from "@app-compose/core"

                const defaults = {}
                const overrides = {}
                const run = { fn: () => 1 }
                createTask({ ...defaults, meta: { name: "load" }, run, ...overrides })
              `,
            },
          ],
        },
      ],
    },
    {
      name: "keeps a nested leading spread in place",
      code: ts`
        import { createTask, literal } from "@app-compose/core"

        const defaults = {}
        createTask({ meta: { name: "load" }, run: { ...defaults, fn: (value) => value, context: literal(0) } })
      `,
      errors: [
        {
          messageId: "invalidOrder",
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { createTask, literal } from "@app-compose/core"

                const defaults = {}
                createTask({ meta: { name: "load" }, run: { ...defaults, context: literal(0), fn: (value) => value } })
              `,
            },
          ],
        },
      ],
    },
    {
      name: "reports without suggesting a move across a nested spread",
      code: ts`
        import { createTask, literal } from "@app-compose/core"

        const options = {}
        createTask({ meta: { name: "load" }, run: { fn: (value) => value, ...options, context: literal(0) } })
      `,
      output: null,
      errors: [{ messageId: "invalidOrder", suggestions: null }],
    },
    {
      name: "reports without suggesting when the options contain a comment",
      code: ts`
        import { createTask } from "@app-compose/core"

        createTask({
          run: { fn: () => 1 },
          meta: { name: /* keep with name */ "load" },
        })
      `,
      output: null,
      errors: [{ messageId: "invalidOrder", suggestions: null }],
    },
    {
      name: "moves extra options to the end in their original order",
      code: ts`
        import { createTask } from "@app-compose/core"

        createTask({ trace: true, run: { fn: () => 1 }, meta: { name: "load" }, debug: false })
      `,
      errors: [
        {
          messageId: "invalidOrder",
          suggestions: [
            {
              messageId: "changeOrder",
              output: ts`
                import { createTask } from "@app-compose/core"

                createTask({ meta: { name: "load" }, run: { fn: () => 1 }, trace: true, debug: false })
              `,
            },
          ],
        },
      ],
    },
  ],
})
