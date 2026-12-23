import { type Spot, type Tag, type Wire, literal, spot, wire } from "@computable"
import { describe, expectTypeOf, it } from "vitest"

describe("wire", () => {
  describe("one target", () => {
    const target = spot<1 | 2>("target")

    it("accepts a narrower source", () => {
      const result = wire({ source: literal(1), target })

      expectTypeOf(result).toEqualTypeOf<Wire>()
    })

    it("accepts a generic Spot", () => {
      const create = <S extends Spot<1 | 2>>(source: S) => wire({ source: { x: source }, target: { x: target } })

      expectTypeOf(create).returns.toEqualTypeOf<Wire>()
    })

    it("rejects a source for a generic target", () => {
      const create = <T>(target: Tag<T>) =>
        // @ts-expect-error - T may not accept 1
        wire({ source: literal(1), target })

      expectTypeOf(create).returns.toEqualTypeOf<Wire>()
    })

    it("rejects a wider source", () => {
      // @ts-expect-error - number is wider than 1 | 2
      const result = wire({ source: literal<number>(1), target })

      expectTypeOf(result).toEqualTypeOf<Wire>()
    })
  })

  describe("structured targets", () => {
    const id = spot<number>("id")
    const name = spot<string>("name")

    it("selects fields and assembles contexts in the same wire", () => {
      const source = { user: literal({ id: 1, name: "Ada" }), settings: { dark: literal(true) } }
      const target = { user: { id }, settings: spot<{ dark: boolean }>("settings") }

      const result = wire({ source, target })

      expectTypeOf(result).toEqualTypeOf<Wire>()
    })

    it("matches a tuple by position", () => {
      const result = wire({ source: literal([1, "Ada"]), target: [id, name] })

      expectTypeOf(result).toEqualTypeOf<Wire>()
    })

    it("rejects symbol keys in the source", () => {
      const key = Symbol()

      const result = wire({
        // @ts-expect-error - symbol keys are not read
        source: { [key]: literal("Ada") },
        target: { id },
      })

      expectTypeOf(result).toEqualTypeOf<Wire>()
    })

    it("rejects symbol keys in the target", () => {
      const key = Symbol()

      const result = wire({
        source: literal({ [key]: "Ada" }),
        // @ts-expect-error - symbol keys are not written
        target: { [key]: name },
      })

      expectTypeOf(result).toEqualTypeOf<Wire>()
    })

    it("rejects a mismatched field", () => {
      const source = { id: literal(1), name: literal(2) }

      // @ts-expect-error - name requires a string
      const result = wire({ source, target: { id, name } })

      expectTypeOf(result).toEqualTypeOf<Wire>()
    })

    it("rejects a missing source field", () => {
      const source = literal({ id: 1 })

      // @ts-expect-error - the target also requires a name
      const result = wire({ source, target: { id, name } })

      expectTypeOf(result).toEqualTypeOf<Wire>()
    })

    it("rejects a projection as a target", () => {
      const user = spot<{ id: number }>("user")

      // @ts-expect-error - projected fields are read-only
      const result = wire({ source: literal(1), target: user.id })

      expectTypeOf(result).toEqualTypeOf<Wire>()
    })
  })

  describe("a union of targets", () => {
    const target = spot<1 | 2>("target") as Tag<1 | 2> | Tag<2 | 3>

    it("accepts a value every target accepts", () => {
      const result = wire({ source: literal(2), target })

      expectTypeOf(result).toEqualTypeOf<Wire>()
    })

    it("rejects a value some target cannot accept", () => {
      // @ts-expect-error - the second target cannot accept 1
      const result = wire({ source: literal(1), target })

      expectTypeOf(result).toEqualTypeOf<Wire>()
    })
  })
})
