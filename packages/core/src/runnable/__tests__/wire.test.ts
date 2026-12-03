import { compose, Node$ } from "@compose"
import { literal, optional } from "@computable"
import { createTask, createWire, tag } from "@runnable"
import { LIBRARY_NAME } from "@shared"
import { describe, expect, it } from "vitest"
import { run } from "../../compose/runner"

describe("createWire", () => {
  describe("meta", () => {
    it("preserves the supplied reference", () => {
      const a = tag<number>("a")
      const meta = { name: "test" }

      const wire = createWire({ meta, source: literal(1), target: a })

      expect(wire.meta).toBe(meta)
    })

    it("freezes the supplied metadata", () => {
      const a = tag<number>("a")
      const wire = createWire({ meta: { name: "test" }, source: literal(1), target: a })

      const frozen = Object.isFrozen(wire.meta)

      expect(frozen).toBe(true)
    })
  })

  describe("in base no-shape mode", () => {
    it("wires up a spot to a single tag", async () => {
      const a = tag<number>("a")
      const wire = createWire({ meta: { name: "a" }, source: literal(42), target: a })

      const app = compose().step(wire)

      const scope = await run(app[Node$])

      expect(scope.get(a.value)).toBe(42)
    })
  })

  describe("in gather mode", () => {
    it("wires merged spots into a single tag", async () => {
      const combined = tag<{ x: number; y: string }>("combined")

      const wire = createWire({
        meta: { name: "combined" },
        source: { x: literal(42), y: literal("beta") },
        target: combined,
      })

      const app = compose().step(wire)
      const scope = await run(app[Node$])

      expect(scope.get(combined.value)).toStrictEqual({ x: 42, y: "beta" })
    })
  })

  describe("in spread mode", () => {
    it("wires a single spot into multiple tags", async () => {
      const a = tag<number>("a")
      const b = tag<string>("b")

      const wire = createWire({ meta: { name: "alpha" }, source: literal({ a: 42, b: "beta" }), target: { a, b } })

      const app = compose().step(wire)
      const scope = await run(app[Node$])

      expect(scope.get(a.value)).toBe(42)
      expect(scope.get(b.value)).toBe("beta")
    })

    it("propagates missing when source is missing", async () => {
      const a = tag<number>("a")
      const b = tag<number>("b")

      type Shape = { a: number; b: [number] }

      const source = createTask<Shape>({ meta: { name: "source" }, run: { fn: () => Promise.reject() } })

      const wire = createWire({ meta: { name: "alpha" }, source: source.result, target: { a, b: [b] } })
      const first = createTask({ meta: { name: "first" }, run: { context: a.value, fn: (value) => value } })
      const second = createTask({ meta: { name: "second" }, run: { context: b.value, fn: (value) => value } })

      const app = compose().step(source).step(wire).step([first, second])
      const scope = await run(app[Node$])

      expect(scope.get(first.status)).toBe("skip")
      expect(scope.get(second.status)).toBe("skip")
    })
  })

  describe("in multi mode", () => {
    it("routes individual spots to their corresponding tags", async () => {
      const a = tag<number>("a")
      const b = tag<string>("b")

      const wire = createWire({
        meta: { name: "alpha" },
        source: { a: literal(5), b: literal("beta") },
        target: { a, b },
      })

      const app = compose().step(wire)
      const scope = await run(app[Node$])

      expect(scope.get(a.value)).toBe(5)
      expect(scope.get(b.value)).toBe("beta")
    })

    it("propagates missing when any required leaf is missing", async () => {
      const a = tag<number>("a")
      const b = tag<number>("b")

      const source = createTask<number>({ meta: { name: "source" }, run: { fn: () => Promise.reject() } })

      const wire = createWire({
        meta: { name: "alpha" },
        source: { a: literal(42), b: source.result },
        target: { a, b },
      })

      const first = createTask({ meta: { name: "first" }, run: { context: a.value, fn: (value) => value } })
      const second = createTask({ meta: { name: "second" }, run: { context: b.value, fn: (value) => value } })

      const app = compose().step(source).step(wire).step([first, second])
      const scope = await run(app[Node$])

      expect(scope.get(first.status)).toBe("skip")
      expect(scope.get(second.status)).toBe("skip")
    })

    it("writes undefined when optional leaf is missing", async () => {
      const a = tag<number>("a")
      const b = tag<number | undefined>("b")

      const source = createTask<number>({ meta: { name: "source" }, run: { fn: () => Promise.reject() } })

      const wire = createWire({
        meta: { name: "alpha" },
        source: { a: literal(42), b: optional(source.result) },
        target: { a, b },
      })
      const reader = createTask({ meta: { name: "reader" }, run: { context: b.value, fn: (value) => value } })

      const app = compose().step(source).step(wire).step(reader)
      const scope = await run(app[Node$])

      expect(scope.get(reader.status)).toBe("done")
      expect(scope.get(reader.result)).toBeUndefined()
    })

    it("routes through nested structure", async () => {
      const a = tag<number>("a")
      const b = tag<string>("b")

      const task = createTask({ meta: { name: "test" }, run: { fn: () => "beta" } })

      const wire = createWire({
        meta: { name: "alpha" },
        source: { nested: { a: literal(42) }, b: task.result },
        target: { nested: { a }, b },
      })

      const app = compose().step(task).step(wire)
      const scope = await run(app[Node$])

      expect(scope.get(a.value)).toBe(42)
      expect(scope.get(b.value)).toBe("beta")
    })

    it("routes through a tuple structure", async () => {
      const a = tag<number>("a")
      const b = tag<string>("b")

      const wire = createWire({
        meta: { name: "alpha" },
        source: literal([42, "beta"] as [number, string]),
        target: [a, b],
      })

      const app = compose().step(wire)
      const scope = await run(app[Node$])

      expect(scope.get(a.value)).toBe(42)
      expect(scope.get(b.value)).toBe("beta")
    })
  })

  describe("validation", () => {
    it("throws on duplicate tag in destination", () => {
      const a = tag<number>("a")
      const error = `${LIBRARY_NAME} Duplicate tag "a" found in Wire destination.`

      expect(() =>
        createWire({ meta: { name: "alpha" }, source: literal({ x: 1, y: 2 }), target: { x: a, y: a } as any }),
      ).toThrow(error)
    })

    it("throws on invalid shape leaf", () => {
      const error = `${LIBRARY_NAME} Invalid shape not-a-tag provided to Wire at path "".`

      const create = () => createWire({ meta: { name: "alpha" }, source: literal(1), target: "not-a-tag" as any })

      expect(create).toThrow(error)
    })

    it("throws on invalid shape leaf at nested path", () => {
      const a = tag<number>("a")
      const error = `${LIBRARY_NAME} Invalid shape 42 provided to Wire at path "b".`

      const create = () =>
        createWire({ meta: { name: "alpha" }, source: literal({ a: 1, b: 2 }), target: { a, b: 42 } as any })

      expect(create).toThrow(error)
    })
  })
})
