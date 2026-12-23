import { type Spot, literal, reference, shape } from "@computable"
import { is } from "@is"
import { describe, expectTypeOf, it } from "vitest"

describe("shape", () => {
  describe("without a mapper", () => {
    it("keeps a Spot's value", () => {
      const result = shape(literal<number>(1))
      expectTypeOf(result).toEqualTypeOf<Spot<number>>()
    })

    it("builds a record from Spots", () => {
      const result = shape({ a: literal<number>(1), b: reference<string>(Symbol()) })

      expectTypeOf(result).toEqualTypeOf<Spot<{ a: number; b: string }>>()
    })

    it("builds a readonly tuple from Spots", () => {
      const result = shape([literal(1), reference<string>(Symbol())] as const)

      expectTypeOf(result).toEqualTypeOf<Spot<readonly [1, string]>>()
    })

    it("accepts a union of Spots", () => {
      const create = (source: Spot<number> | Spot<string>) => shape(source)

      const result = create(literal(42))

      expectTypeOf(result).toEqualTypeOf<Spot<number | string>>()
    })

    it("accepts a generic value narrowed to a Spot", () => {
      const create = <T>(source: T | Spot<T>) => (is.spot(source) ? shape(source) : literal(source))

      const result = create(literal<number>(42))

      expectTypeOf(result).toEqualTypeOf<Spot<number>>()
    })

    it("reads a record narrowed to a Spot as unknown", () => {
      const create = (source: Spot<string> | { a: Spot<number> }) => (is.spot(source) ? shape(source) : undefined)

      expectTypeOf(create).returns.toEqualTypeOf<Spot<unknown> | undefined>()
    })

    it("rejects a union with an invalid member", () => {
      const create = (source: { a: Spot<number> } | { a: Spot<string>; b: number }) =>
        // @ts-expect-error - b must be a Spot
        shape(source)

      expectTypeOf(create).returns.toEqualTypeOf<Spot<never>>()
    })

    it("rejects bare values", () => {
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
    it("infers its input from a generic Spot", () => {
      const create = <S extends Spot<unknown>>(x: S) => shape({ x }, (input) => input.x)

      const result = create(literal<number>(42))

      expectTypeOf(result).toEqualTypeOf<Spot<number>>()
    })

    it("infers its input from a union of Spots", () => {
      const create = (source: Spot<number> | Spot<string>) => shape(source, (input) => input)

      const result = create(literal(42))

      expectTypeOf(result).toEqualTypeOf<Spot<number | string>>()
    })

    it("keeps a returned promise as is", () => {
      const source = literal<number>(42)

      const result = shape(source, (input) => Promise.resolve(input))

      expectTypeOf(result).toEqualTypeOf<Spot<Promise<number>>>()
    })

    it("rejects a mapper that does not accept the source", () => {
      const source = literal<number | string>(42)
      const fn = (input: number) => input

      // @ts-expect-error - the mapper must also accept strings
      const result = shape(source, fn)

      expectTypeOf(result).toEqualTypeOf<Spot<number>>()
    })
  })

  describe("with a value hint", () => {
    it("returns a Spot of the declared value", () => {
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

    it("returns a Spot of the declared mapper result", () => {
      const source = literal(42)

      const result = shape<number, string>(source, (input) => input.toFixed())

      expectTypeOf(result).toEqualTypeOf<Spot<string>>()
    })
  })
})
