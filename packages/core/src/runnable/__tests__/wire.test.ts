import { compose, Node$ } from "@compose"
import { literal, optional } from "@computable"
import { createTask, createWire, tag } from "@runnable"
import { LIBRARY_NAME } from "@shared"
import { describe, expect, it, vi } from "vitest"
import { run } from "../../compose/runner"

const meta = { name: "test" }

const a = tag<number>("a")
const b = tag<string>("b")

describe("createWire", () => {
  describe("meta", () => {
    it("preserves the supplied reference", () => {
      const wire = createWire({ meta, source: literal(1), target: a })

      expect(wire.meta).toBe(meta)
    })

    it("freezes the supplied metadata", () => {
      const wire = createWire({ meta: { name: "test" }, source: literal(1), target: a })

      const frozen = Object.isFrozen(wire.meta)

      expect(frozen).toBe(true)
    })
  })

  describe("to one tag", () => {
    it("writes a Spot's value", async () => {
      const wire = createWire({ meta, source: literal(42), target: a })

      const app = compose().step(wire)
      const scope = await run(app[Node$])

      expect(scope.get(a.value)).toBe(42)
    })

    it("writes a record gathered from Spots", async () => {
      const point = tag<{ x: number; y: string }>("point")
      const wire = createWire({ meta, source: { x: literal(42), y: literal("beta") }, target: point })

      const app = compose().step(wire)
      const scope = await run(app[Node$])

      expect(scope.get(point.value)).toStrictEqual({ x: 42, y: "beta" })
    })
  })

  describe("to a record of tags", () => {
    it("writes each field of a Spot's value", async () => {
      const wire = createWire({ meta, source: literal({ a: 42, b: "beta" }), target: { a, b } })

      const app = compose().step(wire)
      const scope = await run(app[Node$])

      expect(scope.get(a.value)).toBe(42)
      expect(scope.get(b.value)).toBe("beta")
    })

    it("writes each Spot to its tag", async () => {
      const wire = createWire({ meta, source: { a: literal(5), b: literal("beta") }, target: { a, b } })

      const app = compose().step(wire)
      const scope = await run(app[Node$])

      expect(scope.get(a.value)).toBe(5)
      expect(scope.get(b.value)).toBe("beta")
    })

    it("writes through a nested record", async () => {
      const task = createTask({ meta, run: { fn: () => "beta" } })

      const wire = createWire({
        meta,
        source: { nested: { a: literal(42) }, b: task.result },
        target: { nested: { a }, b },
      })

      const app = compose().step(task).step(wire)
      const scope = await run(app[Node$])

      expect(scope.get(a.value)).toBe(42)
      expect(scope.get(b.value)).toBe("beta")
    })

    it("writes undefined for a missing optional leaf", async () => {
      const b = tag<number | undefined>("b")

      const source = createTask<number>({ meta, run: { fn: () => Promise.reject() } })
      const wire = createWire({ meta, source: { a: literal(42), b: optional(source.result) }, target: { a, b } })

      const reader = createTask({ meta, run: { context: b.value, fn: (value) => value } })

      const app = compose().step(source).step(wire).step(reader)
      const scope = await run(app[Node$])

      expect(scope.get(reader.status)).toBe("done")
      expect(scope.get(reader.result)).toBeUndefined()
    })

    it("skips readers when a required leaf is missing", async () => {
      const b = tag<number>("b")

      const source = createTask<number>({ meta, run: { fn: () => Promise.reject() } })
      const wire = createWire({ meta, source: { a: literal(42), b: source.result }, target: { a, b } })

      const first = createTask({ meta, run: { context: a.value, fn: (value) => value } })
      const second = createTask({ meta, run: { context: b.value, fn: (value) => value } })

      const app = compose().step(source).step(wire).step([first, second])
      const scope = await run(app[Node$])

      expect(scope.get(first.status)).toBe("skip")
      expect(scope.get(second.status)).toBe("skip")
    })

    it("skips readers when the source is missing", async () => {
      const b = tag<number>("b")

      const source = createTask<{ a: number; b: [number] }>({ meta, run: { fn: () => Promise.reject() } })
      const wire = createWire({ meta, source: source.result, target: { a, b: [b] } })

      const first = createTask({ meta, run: { context: a.value, fn: (value) => value } })
      const second = createTask({ meta, run: { context: b.value, fn: (value) => value } })

      const app = compose().step(source).step(wire).step([first, second])
      const scope = await run(app[Node$])

      expect(scope.get(first.status)).toBe("skip")
      expect(scope.get(second.status)).toBe("skip")
    })
  })

  describe("to a tuple of tags", () => {
    it("writes each item of a Spot's value", async () => {
      const wire = createWire({ meta, source: literal([42, "beta"] as [number, string]), target: [a, b] })

      const app = compose().step(wire)
      const scope = await run(app[Node$])

      expect(scope.get(a.value)).toBe(42)
      expect(scope.get(b.value)).toBe("beta")
    })
  })

  describe("map", () => {
    it("writes the mapped value", async () => {
      const wire = createWire({
        meta,
        source: { first: literal("A"), last: literal("B") },
        map: ({ first, last }) => `${first} ${last}`,
        target: b,
      })

      const app = compose().step(wire)
      const scope = await run(app[Node$])

      expect(scope.get(b.value)).toBe("A B")
    })

    it("receives a source promise as is", async () => {
      const source = Promise.resolve(2)
      const map = vi.fn(() => 3)

      const wire = createWire({ meta, source: literal(source), map, target: a })

      const app = compose().step(wire)
      await run(app[Node$])

      expect(map).toHaveBeenCalledExactlyOnceWith(source)
    })

    it("writes a returned promise as is", async () => {
      const result = Promise.resolve(3)
      const target = tag<Promise<number>>("result")

      const wire = createWire({ meta, source: literal(2), map: () => result, target })

      const app = compose().step(wire)
      const scope = await run(app[Node$])

      expect(scope.get(target.value)).toBe(result)
    })

    it("skips readers when it throws", async () => {
      const map = vi.fn<(value: string) => number>().mockThrow(new Error())

      const wire = createWire({ meta, source: literal("in"), map, target: a })
      const reader = createTask({ meta, run: { context: a.value, fn: (value) => value } })

      const app = compose().step(wire).step(reader)
      const scope = await run(app[Node$])

      expect(scope.get(reader.status)).toBe("skip")
    })
  })

  describe("target", () => {
    it("throws on a duplicate tag", () => {
      const create = () => createWire({ meta, source: literal({ x: 1, y: 2 }), target: { x: a, y: a } })

      expect(create).toThrow(`${LIBRARY_NAME} Duplicate tag "a" found in Wire destination.`)
    })

    it("throws on a value that is not a tag", () => {
      const config = { meta, source: literal(1), target: "not-a-tag" }

      // @ts-expect-error - exercise runtime validation on a non-tag target
      const create = () => createWire(config)

      expect(create).toThrow(`${LIBRARY_NAME} Invalid shape not-a-tag provided to Wire at path "".`)
    })

    it("throws on a nested value that is not a tag", () => {
      const config = { meta, source: literal({ a: 1, b: 2 }), target: { a, b: 42 } }

      // @ts-expect-error - exercise runtime validation on a non-tag leaf
      const create = () => createWire(config)

      expect(create).toThrow(`${LIBRARY_NAME} Invalid shape 42 provided to Wire at path "b".`)
    })

    it("throws on a read-only tag", () => {
      const config = { meta, source: literal({ count: 1 }), target: { count: tag.readonly(a) } }

      // @ts-expect-error - exercise runtime validation on a read-only target
      const create = () => createWire(config)

      expect(create).toThrow(`${LIBRARY_NAME} Read-only tag "a" can't be a Wire target at path "count".`)
    })
  })
})
