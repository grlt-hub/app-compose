import { compose, literal, shape, type Spot, createTask, createWire, tag } from "@app-compose/core"
import { describe, expect, it, vi } from "vitest"

const TIME_BUDGET = 400

const double = (x: number) => x * 2

describe("multi layer, compute shapes", () => {
  const rootTag = tag<number>("root")
  const wire = createWire({ meta: { name: "root" }, source: literal(1), target: rootTag })

  let app = compose().meta({ name: "bench" }).step(wire)

  let previous: Spot<number> = rootTag.value

  for (let layer = 0; layer < 20; layer++) {
    const l = shape({ layer: literal(layer), previous }, ({ layer, previous }) => layer + previous)

    const a = tag<number>(`${layer}:a`)
    const b = tag<number>(`${layer}:b`)
    const c = tag<number>(`${layer}:c`)
    const d = tag<number>(`${layer}:d`)

    const task = createTask({
      meta: { name: `${layer}:task` },
      run: {
        context: [a.value, b.value, c.value, d.value],
        fn: (list) => list.reduce((acc, x) => acc + x, 0),
      },
    })

    app = app
      .step([
        createWire({ meta: { name: `${layer}:a` }, source: shape(l, double), target: a }),
        createWire({ meta: { name: `${layer}:b` }, source: shape(l, double), target: b }),
      ])
      .step([
        createWire({ meta: { name: `${layer}:c` }, source: shape(l, double), target: c }),
        createWire({ meta: { name: `${layer}:d` }, source: shape(l, double), target: d }),
      ])
      .step(task)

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
