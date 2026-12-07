import { literal } from "@computable"
import { createWire, tag, type Tag, type Wire } from "@runnable"
import { describe, expectTypeOf, it } from "vitest"

const meta = { name: "test" }

const a = tag<number>("a")
const b = tag<string>("b")

describe("createWire", () => {
  describe("meta", () => {
    it("requires a string name", () => {
      expectTypeOf(createWire).parameter(0).toHaveProperty("meta").toHaveProperty("name").toEqualTypeOf<string>()
    })

    it("rejects a config without metadata", () => {
      // @ts-expect-error - meta is required
      const wire = createWire({ source: literal(1), target: a })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("rejects metadata without a name", () => {
      // @ts-expect-error - meta.name is required
      const wire = createWire({ meta: {}, source: literal(1), target: a })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })
  })

  describe("source", () => {
    it("accepts a Spot for a tag", () => {
      const wire = createWire({ meta, source: literal(1), target: a })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("accepts a record of Spots for a record of tags", () => {
      const wire = createWire({ meta, source: { a: literal(1), b: literal("x") }, target: { a, b } })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("accepts a nested record of Spots for nested tags", () => {
      const wire = createWire({ meta, source: { x: { a: literal(1) }, b: literal("x") }, target: { x: { a }, b } })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("accepts a Spot of a record for a record of tags", () => {
      const wire = createWire({ meta, source: literal({ a: 1, b: "x" }), target: { a, b } })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("accepts a Spot of a tuple for a tuple of tags", () => {
      const wire = createWire({ meta, source: literal([1, "x"]), target: [a, b] })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("accepts a nested Spot of a tuple for nested tags", () => {
      const wire = createWire({ meta, source: { b: literal([1, "x"]) }, target: { b: [a, b] } })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("accepts a narrower value", () => {
      const wire = createWire({ meta, source: literal<1 | 2>(1), target: a })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("rejects a wider value", () => {
      const narrow = tag<1 | 2>("narrow")

      // @ts-expect-error - number is wider than 1 | 2
      const wire = createWire({ meta, source: literal<number>(1), target: narrow })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("rejects a mismatched value", () => {
      // @ts-expect-error - string is not assignable to number
      const wire = createWire({ meta, source: literal("x"), target: a })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("rejects symbol keys", () => {
      const key = Symbol()

      const wire = createWire({
        meta,
        source: {
          a: literal(1),
          // @ts-expect-error - symbol keys are not read
          [key]: literal("x"),
        },
        target: { a },
      })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })
  })

  describe("target", () => {
    it("rejects a read-only tag", () => {
      // @ts-expect-error - a wire target needs write capability
      const wire = createWire({ meta, source: literal(1), target: tag.readonly(a) })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("rejects a value that is not a tag", () => {
      const wire = createWire({
        meta,
        source: literal({ a: "test" }),
        // @ts-expect-error - target must be a tag or shape of tags
        target: { a: "error-value" },
      })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("rejects symbol keys", () => {
      const key = Symbol()

      const wire = createWire({
        meta,
        source: literal({ a: 1, [key]: "x" }),
        target: {
          a,
          // @ts-expect-error - symbol keys are not written
          [key]: b,
        },
      })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })
  })

  describe("map", () => {
    const source = [a.value, b.value] as const
    const target = [b, a] as const

    it("infers its input from the source", () => {
      const wire = createWire({ meta, source, map: ([count, label]) => [label.toUpperCase(), Math.abs(count)], target })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("rejects a result that does not fit the target", () => {
      // @ts-expect-error - the first target expects a string
      const wire = createWire({ meta, source, map: ([count, label]) => [count, label], target })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })
  })

  describe("with a union of targets", () => {
    const either = tag<1 | 2>("either") as Tag<1 | 2> | Tag<2 | 3>

    it("accepts a value every target accepts", () => {
      const wire = createWire({ meta, source: literal(2), target: either })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("rejects a value some target cannot accept", () => {
      // @ts-expect-error - the second tag cannot accept 1
      const wire = createWire({ meta, source: literal(1), target: either })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })
  })
})
