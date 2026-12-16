import {
  createComputer,
  literal,
  Missing$,
  reference,
  shape,
  type LinkTable,
  type Registry,
  type SpotInternal,
} from "@computable"
import { describe, expect, it, vi } from "vitest"

const link: LinkTable = new Map()
const registry: Registry = new Map()

const { compute } = createComputer({ link, registry })

describe("shape", () => {
  it("caches a mapped shape separately from its source", () => {
    const source = shape({ value: literal(1) })
    const mapped = shape(source, ({ value }) => value + 1)

    const registry: Registry = new Map()
    const { compute } = createComputer({ registry, link })

    const result = compute(mapped as SpotInternal)

    expect(result).toBe(2)
    expect(registry.size).toBe(2)
  })

  describe("without a mapper", () => {
    it("passes a Spot's value through", () => {
      const spot = shape(literal(42)) as SpotInternal

      const result = compute(spot)

      expect(result).toBe(42)
    })

    it("builds a record from Spots", () => {
      const spot = shape({ a: literal(42), b: literal("other") }) as SpotInternal

      const result = compute(spot)

      expect(result).toStrictEqual({ a: 42, b: "other" })
    })
  })

  describe("with a mapper", () => {
    it("passes a promise to the mapper by reference", () => {
      const fn = vi.fn(() => 0)
      const value = Promise.resolve(42)

      const spot = shape(literal(value), fn)

      compute(spot as SpotInternal)

      expect(fn).toHaveBeenCalledExactlyOnceWith(value)
    })

    it("preserves the promise returned by the mapper", () => {
      const value = Promise.resolve(42)

      const spot = shape(literal(1), () => value)

      const result = compute(spot as SpotInternal)

      expect(result).toBe(value)
    })

    it("maps a Spot's value", () => {
      const spot = shape(literal<string>("test"), (value) => value.length) as SpotInternal

      const result = compute(spot)

      expect(result).toBe(4)
    })

    it("maps a record of Spots", () => {
      const spot = shape({ a: literal<string>("test") }, ({ a }) => a.length) as SpotInternal

      const result = compute(spot)

      expect(result).toBe(4)
    })

    it("resolves to Missing$ when the mapper throws", () => {
      const raise = vi.fn<(value: number) => never>().mockThrow(new Error("test"))
      const spot = shape(literal<number>(1), raise) as SpotInternal

      const result = compute(spot)

      expect(result).toBe(Missing$)
    })

    it("skips the mapper for a missing source", () => {
      const fn = vi.fn<(value: number) => number>()
      const spot = shape(reference<number>(Symbol()), fn) as SpotInternal

      const result = compute(spot)

      expect(fn).not.toHaveBeenCalled()
      expect(result).toBe(Missing$)
    })
  })
})
