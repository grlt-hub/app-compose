import { describe, expect, it, vi } from "vitest"
import { createComputer } from "../computer"
import { Missing$, type SpotInternal } from "../definition"
import { literal } from "../literal"
import { reference } from "../reference"
import { shape } from "../shape"

const registry = new Map<symbol, unknown>()
const { compute } = createComputer(registry)

describe("shape", () => {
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
