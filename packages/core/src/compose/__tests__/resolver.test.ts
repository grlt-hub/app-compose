import { build, literal, optional, reference, Spot$, type SpotInternal } from "@computable"
import { LIBRARY_NAME } from "@shared"
import { describe, expect, it } from "vitest"
import { resolve } from "../resolver"

describe("resolve", () => {
  describe("a literal", () => {
    it("has no dependencies", () => {
      const spot = literal(42) as SpotInternal

      const result = resolve(spot)

      expect(result).toStrictEqual({ required: new Set(), optional: new Set() })
    })
  })

  describe("a read", () => {
    it("requires its id", () => {
      const id = Symbol()
      const spot = reference(id) as SpotInternal

      const result = resolve(spot)

      expect(result).toStrictEqual({ required: new Set([id]), optional: new Set() })
    })

    it("lists its id as optional when optional", () => {
      const id = Symbol()
      const spot = optional(reference(id)) as SpotInternal

      const result = resolve(spot)

      expect(result).toStrictEqual({ required: new Set(), optional: new Set([id]) })
    })
  })

  describe("a context", () => {
    it("collects nested reads", () => {
      const a = Symbol()
      const b = Symbol()
      const spot = build({ a: reference(a), b: { c: reference(b) } })

      const result = resolve(spot)

      expect(result).toStrictEqual({ required: new Set([a, b]), optional: new Set() })
    })

    it("keeps the optionality of each read in an array", () => {
      const a = Symbol()
      const b = Symbol()
      const spot = build({ a: [reference(a), optional(reference(b))] })

      const result = resolve(spot)

      expect(result).toStrictEqual({ required: new Set([a]), optional: new Set([b]) })
    })

    it("lists every read as optional when optional", () => {
      const id = Symbol()
      const spot = optional(build({ a: reference(id) })) as SpotInternal

      const result = resolve(spot)

      expect(result).toStrictEqual({ required: new Set(), optional: new Set([id]) })
    })

    it("ignores nested literals", () => {
      const spot = build({ a: literal(1) })

      const result = resolve(spot)

      expect(result).toStrictEqual({ required: new Set(), optional: new Set() })
    })

    it("throws on a raw value", () => {
      const spot = build({ a: 42 })

      expect(() => resolve(spot)).toThrow(`${LIBRARY_NAME} Literal value found in context`)
    })
  })

  describe("an invalid Spot", () => {
    it("throws on a Spot without a flavor", () => {
      const spot = { [Spot$]: true } as SpotInternal

      expect(() => resolve(spot)).toThrow("Invalid Unit")
    })
  })
})
