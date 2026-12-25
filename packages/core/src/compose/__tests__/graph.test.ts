import { type ComposeNode, Node$, compose } from "@compose"
import { build, literal, optional, spot, wire } from "@computable"
import { createTask } from "@runnable"
import { describe, expect, it, vi } from "vitest"
import { createAnalyzer } from "../analyzer"
import { graph } from "../graph"

const none = { required: [], optional: [] }

const alpha = createTask({ meta: { name: "alpha" }, run: { fn: () => ({ value: true }) } })

describe("graph", () => {
  describe("meta", () => {
    it.each([
      { type: "seq", create: compose },
      { type: "con", create: compose.concurrent },
    ])("preserves $type metadata", ({ create }) => {
      const app = create().meta({ name: "app" })

      const result = app.graph()

      expect(result.meta).toBe(app[Node$].meta)
    })

    it("preserves runnable metadata", () => {
      const node: ComposeNode.Run = { type: "run", runnable: alpha }

      const result = graph(node, createAnalyzer(node))

      expect(result.meta).toBe(alpha.meta)
    })
  })

  describe("dependencies", () => {
    it("lists none for an independent task", () => {
      const result = compose().step(alpha).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "run",
            kind: "task",
            id: 0,
            meta: { name: "alpha" },
            dependencies: none,
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("marks a missing required read as unmet", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.result.value } })

      const result = compose().step(beta).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "run",
            kind: "task",
            id: 0,
            meta: { name: "beta" },
            dependencies: { ...none, required: ["unmet-dependency"] },
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("links a read to the task that wrote it", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.result.value } })

      const result = compose().step(alpha).step(beta).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: none },
          { type: "run", kind: "task", id: 1, meta: { name: "beta" }, dependencies: { ...none, required: [0] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("links an optional read as optional", () => {
      const beta = createTask({
        meta: { name: "beta" },
        run: { fn: vi.fn(), context: optional(alpha.result.value) },
      })

      const result = compose().step(alpha).step(beta).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: none },
          { type: "run", kind: "task", id: 1, meta: { name: "beta" }, dependencies: { ...none, optional: [0] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("lists none for a literal", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: literal(true) } })

      const result = compose().step(beta).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "run",
            kind: "task",
            id: 0,
            meta: { name: "beta" },
            dependencies: none,
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("links a status read", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.status } })

      const result = compose().step(alpha).step(beta).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: none },
          { type: "run", kind: "task", id: 1, meta: { name: "beta" }, dependencies: { ...none, required: [0] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("links an optional status read as optional", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: optional(alpha.status) } })

      const result = compose().step(alpha).step(beta).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: none },
          { type: "run", kind: "task", id: 1, meta: { name: "beta" }, dependencies: { ...none, optional: [0] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("follows a link to the task that feeds it", () => {
      const value = spot<boolean>("value")
      const link = wire({ source: alpha.result.value, target: value })
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: value } })

      const result = compose().step(alpha).step(beta).link(link).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: none },
          { type: "run", kind: "task", id: 1, meta: { name: "beta" }, dependencies: { ...none, required: [0] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("follows an optional link as optional", () => {
      const value = spot<boolean | undefined>("value")
      const link = wire({ source: optional(alpha.result.value), target: value })

      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: value } })

      const result = compose().step(alpha).step(beta).link(link).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: none },
          { type: "run", kind: "task", id: 1, meta: { name: "beta" }, dependencies: { ...none, optional: [0] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("lists none for a link to a literal", () => {
      const value = spot<boolean>("value")
      const link = wire({ source: literal(false), target: value })
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: value } })

      const result = compose().step(beta).link(link).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "run",
            kind: "task",
            id: 0,
            meta: { name: "beta" },
            dependencies: none,
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("lists a task once for several reads", () => {
      const context = { value: alpha.result.value, status: alpha.status }
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context } })

      const result = compose().step(alpha).step(beta).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: none },
          { type: "run", kind: "task", id: 1, meta: { name: "beta" }, dependencies: { ...none, required: [0] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("omits a missing optional read", () => {
      const beta = createTask({
        meta: { name: "beta" },
        run: { fn: vi.fn(), context: optional(alpha.result.value) },
      })

      const result = compose().step(beta).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "run",
            kind: "task",
            id: 0,
            meta: { name: "beta" },
            dependencies: none,
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("separates required from optional reads", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: () => 1 } })

      const context = { value: alpha.result.value, count: optional(beta.result) }
      const gamma = createTask({ meta: { name: "gamma" }, run: { fn: vi.fn(), context } })

      const result = compose().step(alpha).step(beta).step(gamma).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "run",
            kind: "task",
            id: 0,
            meta: { name: "alpha" },
            dependencies: none,
          },
          {
            type: "run",
            kind: "task",
            id: 1,
            meta: { name: "beta" },
            dependencies: none,
          },
          {
            type: "run",
            kind: "task",
            id: 2,
            meta: { name: "gamma" },
            dependencies: { required: [0], optional: [1] },
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })
  })

  describe("an unresolved context", () => {
    const value = spot<boolean>("value")
    const reader = createTask({ meta: { name: "reader" }, run: { fn: vi.fn(), context: value } })

    it("marks an ambiguous source", () => {
      const link = wire({ source: literal(true), target: value })

      const result = compose().step(reader).link(link).link(link).graph()

      const dependencies = { ...none, required: ["ambiguous-source"] }
      expect(result).toMatchObject({ children: [{ dependencies }] })
    })

    it("marks a cycle", () => {
      const link = wire({ source: value, target: value })

      const result = compose().step(reader).link(link).graph()

      const dependencies = { ...none, required: ["cyclic-dependency"] }
      expect(result).toMatchObject({ children: [{ dependencies }] })
    })

    it("marks an invalid value", () => {
      const link = wire({ source: build<boolean>(42), target: value })

      const result = compose().step(reader).link(link).graph()

      const dependencies = { ...none, required: ["invalid-shape"] }
      expect(result).toMatchObject({ children: [{ dependencies }] })
    })
  })

  describe("tree", () => {
    it("nests a concurrent unit in a named concurrent root", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn() } })

      const result = compose
        .concurrent()
        .meta({ name: "app" })
        .branch(alpha)
        .branch(compose.concurrent().branch(beta))
        .graph()

      const expected = {
        type: "con",
        meta: { name: "app" },
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: none },
          {
            type: "con",
            meta: {},
            children: [
              {
                type: "run",
                kind: "task",
                id: 1,
                meta: { name: "beta" },
                dependencies: none,
              },
            ],
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("emits a con node for an array step", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn() } })

      const result = compose().step([alpha, beta]).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "con",
            meta: {},
            children: [
              {
                type: "run",
                kind: "task",
                id: 0,
                meta: { name: "alpha" },
                dependencies: none,
              },
              {
                type: "run",
                kind: "task",
                id: 1,
                meta: { name: "beta" },
                dependencies: none,
              },
            ],
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("emits a seq node for a nested composer", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.result.value } })

      const result = compose().step(compose().step(alpha).step(beta)).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "seq",
            meta: {},
            children: [
              {
                type: "run",
                kind: "task",
                id: 0,
                meta: { name: "alpha" },
                dependencies: none,
              },
              {
                type: "run",
                kind: "task",
                id: 1,
                meta: { name: "beta" },
                dependencies: { ...none, required: [0] },
              },
            ],
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("numbers runs across concurrent branches in order", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.result.value } })

      const gamma = createTask({ meta: { name: "gamma" }, run: { fn: vi.fn() } })
      const delta = createTask({ meta: { name: "delta" }, run: { fn: vi.fn(), context: gamma.result.value } })

      const result = compose()
        .step([
          compose().meta({ name: "left" }).step(alpha).step(beta),
          compose().meta({ name: "right" }).step(gamma).step(delta),
        ])
        .graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "con",
            meta: {},
            children: [
              {
                type: "seq",
                meta: { name: "left" },
                children: [
                  {
                    type: "run",
                    kind: "task",
                    id: 0,
                    meta: { name: "alpha" },
                    dependencies: none,
                  },
                  {
                    type: "run",
                    kind: "task",
                    id: 1,
                    meta: { name: "beta" },
                    dependencies: { ...none, required: [0] },
                  },
                ],
              },
              {
                type: "seq",
                meta: { name: "right" },
                children: [
                  {
                    type: "run",
                    kind: "task",
                    id: 2,
                    meta: { name: "gamma" },
                    dependencies: none,
                  },
                  {
                    type: "run",
                    kind: "task",
                    id: 3,
                    meta: { name: "delta" },
                    dependencies: { ...none, required: [2] },
                  },
                ],
              },
            ],
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })
  })

  describe("scope", () => {
    it("marks a read of a concurrent sibling as unmet", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.result.value } })

      const result = compose().step([alpha, beta]).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "con",
            meta: {},
            children: [
              {
                type: "run",
                kind: "task",
                id: 0,
                meta: { name: "alpha" },
                dependencies: none,
              },
              {
                type: "run",
                kind: "task",
                id: 1,
                meta: { name: "beta" },
                dependencies: { ...none, required: ["unmet-dependency"] },
              },
            ],
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("marks an optional read of a concurrent sibling as unmet", () => {
      const beta = createTask({
        meta: { name: "beta" },
        run: { fn: vi.fn(), context: optional(alpha.result.value) },
      })

      const result = compose().step([alpha, beta]).graph()

      const dependencies = { ...none, optional: ["unmet-dependency"] }
      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "con",
            meta: {},
            children: [
              { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: none },
              { type: "run", kind: "task", id: 1, meta: { name: "beta" }, dependencies },
            ],
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("marks an optional read of a later step as unmet", () => {
      const beta = createTask({
        meta: { name: "beta" },
        run: { fn: vi.fn(), context: optional(alpha.result.value) },
      })

      const result = compose().step(beta).step(alpha).graph()

      const dependencies = { ...none, optional: ["unmet-dependency"] }
      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "beta" }, dependencies },
          { type: "run", kind: "task", id: 1, meta: { name: "alpha" }, dependencies: none },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("isolates nested concurrent branches", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.result.value } })

      const result = compose()
        .step([compose().step(alpha), compose().step(beta)])
        .graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "con",
            meta: {},
            children: [
              {
                type: "seq",
                meta: {},
                children: [
                  {
                    type: "run",
                    kind: "task",
                    id: 0,
                    meta: { name: "alpha" },
                    dependencies: none,
                  },
                ],
              },
              {
                type: "seq",
                meta: {},
                children: [
                  {
                    type: "run",
                    kind: "task",
                    id: 1,
                    meta: { name: "beta" },
                    dependencies: { ...none, required: ["unmet-dependency"] },
                  },
                ],
              },
            ],
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("exposes concurrent writes to the next step", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.result.value } })

      const result = compose().step([alpha]).step(beta).graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "con",
            meta: {},
            children: [
              {
                type: "run",
                kind: "task",
                id: 0,
                meta: { name: "alpha" },
                dependencies: none,
              },
            ],
          },
          {
            type: "run",
            kind: "task",
            id: 1,
            meta: { name: "beta" },
            dependencies: { ...none, required: [0] },
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("numbers a repeated runnable again", () => {
      /* we're okay that guard-failing `app` produces illogical IDs */

      const a = createTask({ meta: { name: "a" }, run: { fn: vi.fn() } })
      const b = createTask({ meta: { name: "b" }, run: { fn: vi.fn() } })

      const result = compose()
        .step([compose().step(a).step(b), compose().step(b).step(a)])
        .graph()

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "con",
            meta: {},
            children: [
              {
                type: "seq",
                meta: {},
                children: [
                  {
                    type: "run",
                    kind: "task",
                    id: 0,
                    meta: { name: "a" },
                    dependencies: none,
                  },
                  {
                    type: "run",
                    kind: "task",
                    id: 1,
                    meta: { name: "b" },
                    dependencies: none,
                  },
                ],
              },
              {
                type: "seq",
                meta: {},
                children: [
                  {
                    type: "run",
                    kind: "task",
                    id: 2,
                    meta: { name: "b" },
                    dependencies: none,
                  },
                  {
                    type: "run",
                    kind: "task",
                    id: 3,
                    meta: { name: "a" },
                    dependencies: none,
                  },
                ],
              },
            ],
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })
  })
})
