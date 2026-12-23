import { compose, createTask, literal, shape, spot, wire, type Spot } from "@app-compose/core"
import { describe, expect, it, vi } from "vitest"

const TIME_BUDGET = 400

describe("multi layer, compute shapes", () => {
  const root = spot<number>("root")

  const initialize = wire({ source: literal(1), target: root })

  let app = compose().meta({ name: "bench" }).link(initialize)

  let previous: Spot<number> = root

  for (let layer = 0; layer < 20; layer++) {
    const source = shape({ layer: literal(layer), previous }, ({ layer, previous }) => layer + previous)

    const a = spot<number>(`${layer}:a`)
    const b = spot<number>(`${layer}:b`)
    const c = spot<number>(`${layer}:c`)
    const d = spot<number>(`${layer}:d`)

    const task = createTask({
      meta: { name: `${layer}:task` },
      run: {
        context: [a, b, c, d],
        fn: (list) => list.reduce((acc, x) => acc + x, 0),
      },
    })

    const linkA = wire({ source, target: a })
    const linkB = wire({ source, target: b })
    const linkC = wire({ source, target: c })
    const linkD = wire({ source, target: d })

    app = app.step(task).link(linkA).link(linkB).link(linkC).link(linkD)

    previous = task.result
  }

  describe("compose.guard", () => {
    it("app", async ({ bench }) => {
      const promise = bench("app", () => void app.guard()).run({ time: TIME_BUDGET })

      await expect(promise).resolves.toMatchObject({ state: "completed" })
    })
  })

  describe("compose.graph", () => {
    it("app", async ({ bench }) => {
      const promise = bench("app", () => void app.graph()).run({ time: TIME_BUDGET })

      await expect(promise).resolves.toMatchObject({ state: "completed" })
    })
  })
})

describe("single layer, wide sequence", () => {
  let layer = compose()

  for (let i = 0; i < 100; i++) {
    const task = createTask({ meta: { name: `task:${i}` }, run: { fn: vi.fn() } })

    layer = layer.step(task)
  }

  const app = compose().meta({ name: "bench" }).step(layer)

  describe("compose.guard", () => {
    it("app", async ({ bench }) => {
      const promise = bench("app", () => void app.guard()).run({ time: TIME_BUDGET })

      await expect(promise).resolves.toMatchObject({ state: "completed" })
    })
  })

  describe("compose.graph", () => {
    it("app", async ({ bench }) => {
      const promise = bench("app", () => void app.graph()).run({ time: TIME_BUDGET })

      await expect(promise).resolves.toMatchObject({ state: "completed" })
    })
  })
})

describe("multi layer, deep nesting", () => {
  let current = compose().meta({ name: "root" })
  let previous: Spot<number> = literal(1)

  for (let layer = 0; layer < 100; layer++) {
    const task = createTask({ meta: { name: `task:${layer}` }, run: { fn: (v) => v + 1, context: previous } })

    current = compose()
      .meta({ name: `layer:${layer}` })
      .step(current)
      .step(task)

    previous = task.result
  }

  const app = current

  describe("compose.guard", () => {
    it("app", async ({ bench }) => {
      const promise = bench("app", () => void app.guard()).run({ time: TIME_BUDGET })

      await expect(promise).resolves.toMatchObject({ state: "completed" })
    })
  })

  describe("compose.graph", () => {
    it("app", async ({ bench }) => {
      const promise = bench("app", () => void app.graph()).run({ time: TIME_BUDGET })

      await expect(promise).resolves.toMatchObject({ state: "completed" })
    })
  })
})
