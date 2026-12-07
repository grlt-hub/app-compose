import { compose, Node$ } from "@compose"
import { literal, optional } from "@computable"
import { createTask, createWire, tag } from "@runnable"
import { describe, expect, it, vi } from "vitest"
import { graph } from "../graph"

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
      const result = graph({ type: "run", runnable: alpha })

      expect(result.meta).toBe(alpha.meta)
    })
  })

  describe("dependencies", () => {
    it("lists none for an independent task", () => {
      const app = compose().step(alpha)

      const result = graph(app[Node$])

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: { required: [], optional: [] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("marks a missing required read as -1", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.result.value } })

      const app = compose().step(beta)
      const result = graph(app[Node$])

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "beta" }, dependencies: { required: [-1], optional: [] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("links a read to the task that wrote it", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.result.value } })

      const app = compose().step(alpha).step(beta)
      const result = graph(app[Node$])

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: { required: [], optional: [] } },
          { type: "run", kind: "task", id: 1, meta: { name: "beta" }, dependencies: { required: [0], optional: [] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("links an optional read as optional", () => {
      const beta = createTask({
        meta: { name: "beta" },
        run: { fn: vi.fn(), context: optional(alpha.result.value) },
      })

      const app = compose().step(alpha).step(beta)
      const result = graph(app[Node$])

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: { required: [], optional: [] } },
          { type: "run", kind: "task", id: 1, meta: { name: "beta" }, dependencies: { required: [], optional: [0] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("lists none for a literal", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: literal(true) } })

      const app = compose().step(beta)
      const result = graph(app[Node$])

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "beta" }, dependencies: { required: [], optional: [] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("links a status read", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.status } })

      const app = compose().step(alpha).step(beta)
      const result = graph(app[Node$])

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: { required: [], optional: [] } },
          { type: "run", kind: "task", id: 1, meta: { name: "beta" }, dependencies: { required: [0], optional: [] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("links an optional status read as optional", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: optional(alpha.status) } })

      const app = compose().step(alpha).step(beta)
      const result = graph(app[Node$])

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: { required: [], optional: [] } },
          { type: "run", kind: "task", id: 1, meta: { name: "beta" }, dependencies: { required: [], optional: [0] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("links a read through a wire", () => {
      const valueTag = tag<boolean>("value")
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: valueTag.value } })

      const app = compose()
        .step(alpha)
        .step(createWire({ meta: { name: "value" }, source: alpha.result.value, target: valueTag }))
        .step(beta)

      const result = graph(app[Node$])

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "run",
            kind: "task",
            id: 0,
            meta: { name: "alpha" },
            dependencies: { required: [], optional: [] },
          },
          {
            type: "run",
            kind: "wire",
            id: 1,
            meta: { name: "value" },
            dependencies: { required: [0], optional: [] },
          },
          {
            type: "run",
            kind: "task",
            id: 2,
            meta: { name: "beta" },
            dependencies: { required: [1], optional: [] },
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("links optional reads through a wire as optional", () => {
      const valueTag = tag<boolean | undefined>("value")
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: optional(valueTag.value) } })

      const app = compose()
        .step(alpha)
        .step(createWire({ meta: { name: "value" }, source: optional(alpha.result.value), target: valueTag }))
        .step(beta)

      const result = graph(app[Node$])

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "run",
            kind: "task",
            id: 0,
            meta: { name: "alpha" },
            dependencies: { required: [], optional: [] },
          },
          {
            type: "run",
            kind: "wire",
            id: 1,
            meta: { name: "value" },
            dependencies: { required: [], optional: [0] },
          },
          {
            type: "run",
            kind: "task",
            id: 2,
            meta: { name: "beta" },
            dependencies: { required: [], optional: [1] },
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("links a read to a wire fed by a literal", () => {
      const valueTag = tag<boolean>("value")
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: valueTag.value } })

      const app = compose()
        .step(createWire({ meta: { name: "value" }, source: literal(false), target: valueTag }))
        .step(beta)

      const result = graph(app[Node$])

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "run",
            kind: "wire",
            id: 0,
            meta: { name: "value" },
            dependencies: { required: [], optional: [] },
          },
          {
            type: "run",
            kind: "task",
            id: 1,
            meta: { name: "beta" },
            dependencies: { required: [0], optional: [] },
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("omits a missing optional read", () => {
      const beta = createTask({
        meta: { name: "beta" },
        run: { fn: vi.fn(), context: optional(alpha.result.value) },
      })

      const app = compose().step(beta)
      const result = graph(app[Node$])

      const expected = {
        type: "seq",
        meta: {},
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "beta" }, dependencies: { required: [], optional: [] } },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("separates required from optional reads", () => {
      const fn = tag<() => void>("fn")

      const beta = createTask({
        meta: { name: "beta" },
        run: {
          context: { value: alpha.result.value, fn: optional(fn.value) },
          fn: vi.fn(),
        },
      })

      const app = compose()
        .step(alpha)
        .step(createWire({ meta: { name: "fn" }, source: literal(vi.fn()), target: fn }))
        .step(beta)

      const result = graph(app[Node$])

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "run",
            kind: "task",
            id: 0,
            meta: { name: "alpha" },
            dependencies: { required: [], optional: [] },
          },
          {
            type: "run",
            kind: "wire",
            id: 1,
            meta: { name: "fn" },
            dependencies: { required: [], optional: [] },
          },
          {
            type: "run",
            kind: "task",
            id: 2,
            meta: { name: "beta" },
            dependencies: { required: [0], optional: [1] },
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("links every reader of a multi-tag wire", () => {
      const a = tag<number>("a")
      const b = tag<string>("b")

      const first = createTask({ meta: { name: "useA" }, run: { fn: vi.fn(), context: a.value } })
      const second = createTask({ meta: { name: "useB" }, run: { fn: vi.fn(), context: b.value } })

      const wire = createWire({ meta: { name: "multitask" }, source: literal({ a: 1, b: "x" }), target: { a, b } })
      const app = compose().step(wire).step([first, second])

      const result = graph(app[Node$])

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "run",
            kind: "wire",
            id: 0,
            meta: { name: "multitask" },
            dependencies: { required: [], optional: [] },
          },
          {
            type: "con",
            meta: {},
            children: [
              {
                type: "run",
                kind: "task",
                id: 1,
                meta: { name: "useA" },
                dependencies: { required: [0], optional: [] },
              },
              {
                type: "run",
                kind: "task",
                id: 2,
                meta: { name: "useB" },
                dependencies: { required: [0], optional: [] },
              },
            ],
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })
  })

  describe("tree", () => {
    it("nests a concurrent unit in a named concurrent root", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn() } })

      const app = compose.concurrent().meta({ name: "app" }).branch(alpha).branch(compose.concurrent().branch(beta))

      const result = graph(app[Node$])

      const expected = {
        type: "con",
        meta: { name: "app" },
        children: [
          { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: { required: [], optional: [] } },
          {
            type: "con",
            meta: {},
            children: [
              {
                type: "run",
                kind: "task",
                id: 1,
                meta: { name: "beta" },
                dependencies: { required: [], optional: [] },
              },
            ],
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("emits a con node for an array step", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn() } })

      const app = compose().step([alpha, beta])

      const result = graph(app[Node$])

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
                dependencies: { required: [], optional: [] },
              },
              {
                type: "run",
                kind: "task",
                id: 1,
                meta: { name: "beta" },
                dependencies: { required: [], optional: [] },
              },
            ],
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("emits a seq node for a nested composer", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.result.value } })

      const inner = compose().step(alpha).step(beta)
      const app = compose().step(inner)

      const result = graph(app[Node$])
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
                dependencies: { required: [], optional: [] },
              },
              {
                type: "run",
                kind: "task",
                id: 1,
                meta: { name: "beta" },
                dependencies: { required: [0], optional: [] },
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

      const app = compose().step([
        compose().meta({ name: "left" }).step(alpha).step(beta),
        compose().meta({ name: "right" }).step(gamma).step(delta),
      ])
      const result = graph(app[Node$])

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
                    dependencies: { required: [], optional: [] },
                  },
                  {
                    type: "run",
                    kind: "task",
                    id: 1,
                    meta: { name: "beta" },
                    dependencies: { required: [0], optional: [] },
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
                    dependencies: { required: [], optional: [] },
                  },
                  {
                    type: "run",
                    kind: "task",
                    id: 3,
                    meta: { name: "delta" },
                    dependencies: { required: [2], optional: [] },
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
    it("marks a read of a concurrent sibling as -1", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.result.value } })

      const app = compose().step([alpha, beta])
      const result = graph(app[Node$])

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
                dependencies: { required: [], optional: [] },
              },
              {
                type: "run",
                kind: "task",
                id: 1,
                meta: { name: "beta" },
                dependencies: { required: [-1], optional: [] },
              },
            ],
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("omits an optional read of a concurrent sibling", () => {
      const beta = createTask({
        meta: { name: "beta" },
        run: { fn: vi.fn(), context: optional(alpha.result.value) },
      })

      const app = compose().step([alpha, beta])
      const result = graph(app[Node$])

      const empty = { required: [], optional: [] }

      const expected = {
        type: "seq",
        meta: {},
        children: [
          {
            type: "con",
            meta: {},
            children: [
              { type: "run", kind: "task", id: 0, meta: { name: "alpha" }, dependencies: empty },
              { type: "run", kind: "task", id: 1, meta: { name: "beta" }, dependencies: empty },
            ],
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("isolates nested concurrent branches", () => {
      const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: alpha.result.value } })

      const app = compose().step([compose().step(alpha), compose().step(beta)])
      const result = graph(app[Node$])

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
                    dependencies: { required: [], optional: [] },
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
                    dependencies: { required: [-1], optional: [] },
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

      const app = compose().step([alpha]).step(beta)
      const result = graph(app[Node$])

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
                dependencies: { required: [], optional: [] },
              },
            ],
          },
          {
            type: "run",
            kind: "task",
            id: 1,
            meta: { name: "beta" },
            dependencies: { required: [0], optional: [] },
          },
        ],
      }

      expect(result).toStrictEqual(expected)
    })

    it("numbers a repeated runnable again", () => {
      /* we're okay that guard-failing `app` produces illogical IDs */

      const a = createTask({ meta: { name: "a" }, run: { fn: vi.fn() } })
      const b = createTask({ meta: { name: "b" }, run: { fn: vi.fn() } })

      const app = compose().step([compose().step(a).step(b), compose().step(b).step(a)])
      const result = graph(app[Node$])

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
                    dependencies: { required: [], optional: [] },
                  },
                  {
                    type: "run",
                    kind: "task",
                    id: 1,
                    meta: { name: "b" },
                    dependencies: { required: [], optional: [] },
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
                    dependencies: { required: [], optional: [] },
                  },
                  {
                    type: "run",
                    kind: "task",
                    id: 3,
                    meta: { name: "a" },
                    dependencies: { required: [], optional: [] },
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
