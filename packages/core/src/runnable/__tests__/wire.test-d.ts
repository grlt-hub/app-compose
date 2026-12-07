import { literal } from "@computable"
import { createWire, tag, type ReadonlyTag, type Tag, type Wire } from "@runnable"
import { describe, expectTypeOf, it } from "vitest"

describe("createWire", () => {
  const a = tag<number>("a")
  const b = tag<string>("b")

  it("allows a wider read view of a tag", () => {
    expectTypeOf(b).toExtend<ReadonlyTag<string | number>>()
  })

  it("rejects widening a writable tag", () => {
    expectTypeOf(b).not.toExtend<Tag<string | number>>()
  })

  describe("meta", () => {
    it("accepts a name", () => {
      createWire({ meta: { name: "test" }, source: literal(1), target: a })

      expectTypeOf(createWire).parameter(0).toHaveProperty("meta").toHaveProperty("name").toEqualTypeOf<string>()
    })

    it("rejects missing metadata or name", () => {
      const config = { source: literal(1), target: a }

      // @ts-expect-error - meta is required
      expectTypeOf(createWire(config)).toEqualTypeOf<Wire>()
      // @ts-expect-error - meta.name is required
      expectTypeOf(createWire({ meta: {}, ...config })).toEqualTypeOf<Wire>()
    })
  })

  it("maps a single tag", () => {
    const wire = createWire({ meta: { name: "a" }, source: literal(1), target: a })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })

  it("rejects a read-only tag as target", () => {
    const target: ReadonlyTag<number> = a

    // @ts-expect-error - a wire target needs write capability
    const wire = createWire({ meta: { name: "a" }, source: literal(1), target })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })

  it("maps a built value into individual tags", () => {
    const wire = createWire({ meta: { name: "values" }, source: { a: literal(1), b: literal("x") }, target: { a, b } })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })

  it("maps a nested built value into individual tags", () => {
    const wire = createWire({
      meta: { name: "alpha" },
      source: { x: { a: literal(1) }, b: literal("hi") },
      target: { x: { a }, b },
    })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })

  it("spreads top-level shape into multiple tags", () => {
    const wire = createWire({ meta: { name: "alpha" }, source: literal({ a: 1, b: "x" }), target: { a, b } })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })

  it("spreads top-level tuple into multiple tags", () => {
    const wire = createWire({ meta: { name: "alpha" }, source: literal([1, "x"]), target: [a, b] })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })

  it("spreads nested tuple into multiple tags", () => {
    const wire = createWire({ meta: { name: "alpha" }, source: { b: literal([1, "x"]) }, target: { b: [a, b] } })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })

  it("rejects mismatched types", () => {
    // @ts-expect-error - string is not assignable to number
    const wire = createWire({ meta: { name: "a" }, source: literal("x"), target: a })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })

  it("rejects wider source into narrower target", () => {
    const a = tag<1 | 2>("a")

    // @ts-expect-error - number is wider than 1 | 2
    const wire = createWire({ meta: { name: "a" }, source: literal<number>(1), target: a })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })

  it("accepts narrower source into wider target", () => {
    const wire = createWire({ meta: { name: "a" }, source: literal<1 | 2>(1), target: a })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })

  it("rejects non-tag target", () => {
    const wire = createWire({
      meta: { name: "alpha" },
      source: literal({ a: "test" }),
      // @ts-expect-error - target must be a tag or shape of tags
      target: { a: "error-value" },
    })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })

  it("rejects a symbol-keyed source", () => {
    const key = Symbol()

    const wire = createWire({
      meta: { name: "alpha" },
      source: {
        a: literal(1),
        // @ts-expect-error - symbol keys are not read
        [key]: literal("x"),
      },
      target: { a },
    })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })

  it("rejects a symbol-keyed target", () => {
    const key = Symbol()

    const wire = createWire({
      meta: { name: "alpha" },
      source: literal({ a: 1, [key]: "x" }),
      target: {
        a,
        // @ts-expect-error - symbol keys are not written
        [key]: b,
      },
    })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })

  describe("map", () => {
    const meta = { name: "mapped" }
    const source = [a.value, b.value] as const
    const target = [b, a] as const

    it("infers the mapper input from a tuple source", () => {
      const wire = createWire({ meta, source, map: ([count, label]) => [label.toUpperCase(), Math.abs(count)], target })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })

    it("rejects a mapper result that does not match the target", () => {
      // @ts-expect-error - the first target expects a string
      const wire = createWire({ meta, source, map: ([count, label]) => [count, label], target })

      expectTypeOf(wire).toEqualTypeOf<Wire>()
    })
  })

  describe("union target", () => {
    const meta = { name: "choice" }
    const ambiguous = tag<1 | 2>("ambiguous") as Tag<1 | 2> | Tag<2 | 3>

    it("accepts a value shared by every possible target", () => {
      expectTypeOf(createWire({ meta, source: literal(2), target: ambiguous })).toEqualTypeOf<Wire>()
    })

    it("rejects a value some targets cannot accept", () => {
      // @ts-expect-error - the second tag cannot accept 1
      expectTypeOf(createWire({ meta, source: literal(1), target: ambiguous })).toEqualTypeOf<Wire>()
    })
  })
})
