import { describe, expectTypeOf, it } from "vitest"
import type { Spot } from "../definition"
import { literal } from "../literal"
import { reference } from "../reference"
import { shape } from "../shape"

describe("shape", () => {
  describe("in no-fn overload", () => {
    it("maps single spot -> Spot of its value", () => {
      const result = shape(literal<number>(1))
      expectTypeOf(result).toEqualTypeOf<Spot<number>>()
    })

    it("builds record of spots -> Spot<record>", () => {
      const result = shape({ a: literal<number>(1), b: reference<string>(Symbol()) })

      expectTypeOf(result).toEqualTypeOf<Spot<{ a: number; b: string }>>()
    })

    it("builds tuple of spots -> Spot<tuple>", () => {
      const result = shape([literal(1), reference<string>(Symbol())] as const)

      expectTypeOf(result).toEqualTypeOf<Spot<readonly [1, string]>>()
    })

    it("infers union inputs", () => {
      const create = (source: Spot<number> | Spot<string>) => shape(source)

      const result = create(literal(42))

      expectTypeOf(result).toEqualTypeOf<Spot<number | string>>()
    })

    it("rejects raw context values", () => {
      const source = { value: 42 }

      // @ts-expect-error - context values must be Spots
      const result = shape(source)

      expectTypeOf(result).toEqualTypeOf<Spot<never>>()
    })

    it("rejects symbol keys", () => {
      const key = Symbol()
      const source = { [key]: literal(42) }

      // @ts-expect-error - symbol keys are not read
      const result = shape(source)

      expectTypeOf(result).toEqualTypeOf<Spot<never>>()
    })
  })

  describe("with a mapper", () => {
    it("infers its input from the source union", () => {
      const create = (source: Spot<number> | Spot<string>) => shape(source, (input) => input)

      const result = create(literal(42))

      expectTypeOf(result).toEqualTypeOf<Spot<number | string>>()
    })

    it("preserves the returned promise type", () => {
      const source = literal<number>(42)

      const result = shape(source, (input) => Promise.resolve(input))

      expectTypeOf(result).toEqualTypeOf<Spot<Promise<number>>>()
    })

    it("rejects a mapper that cannot handle the source", () => {
      const source = literal<number | string>(42)
      const fn = (input: number) => input

      // @ts-expect-error - the mapper must also accept strings
      const result = shape(source, fn)

      expectTypeOf(result).toEqualTypeOf<Spot<number>>()
    })
  })

  describe("with a value hint", () => {
    it("preserves the declared context value", () => {
      const source = { value: literal(42) }

      const result = shape<{ value: number }>(source)

      expectTypeOf(result).toEqualTypeOf<Spot<{ value: number }>>()
    })

    it("rejects symbol keys", () => {
      const key = Symbol()
      const source = { [key]: literal(42) }

      // @ts-expect-error - symbol keys are not read
      const result = shape<{ [key]: number }>(source)

      expectTypeOf(result).toEqualTypeOf<Spot<{ [key]: number }>>()
    })

    it("preserves the declared mapper input and return", () => {
      const source = literal(42)

      const result = shape<number, string>(source, (input) => input.toFixed())

      expectTypeOf(result).toEqualTypeOf<Spot<string>>()
    })
  })
})
