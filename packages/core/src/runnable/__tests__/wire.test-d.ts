import { literal } from "@computable"
import { createWire, tag, type Wire } from "@runnable"
import { describe, expectTypeOf, it } from "vitest"

describe("createWire", () => {
  const a = tag<number>("a")
  const b = tag<string>("b")

  describe("meta", () => {
    it("requires a name", () => {
      const config = { source: literal(1), target: a }

      createWire({ meta: { name: "test" }, ...config })

      // @ts-expect-error - meta is required
      createWire(config)
      // @ts-expect-error - meta.name is required
      createWire({ meta: {}, ...config })

      expectTypeOf(createWire).parameter(0).toHaveProperty("meta").toHaveProperty("name").toEqualTypeOf<string>()
    })
  })

  it("maps a single tag", () => {
    const wire = createWire({ meta: { name: "a" }, source: literal(1), target: a })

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
      // @ts-expect-error - target must be a tag or shape of tags
      source: literal({ a: "test" }),
      // @ts-expect-error - target must be a tag or shape of tags
      target: { a: "error-value" },
    })

    expectTypeOf(wire).toEqualTypeOf<Wire>()
  })
})
