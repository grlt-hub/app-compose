import { describe, expect, it } from "vitest"
import { createComputer } from "../computer"
import { Missing$, type SpotInternal } from "../definition"
import { optional } from "../optional"
import { reference } from "../reference"

const registry = new Map<symbol, unknown>()
const { compute } = createComputer(registry)

describe("reference.lensed", () => {
  it("reads a nested field", () => {
    const key = Symbol()
    const spot = reference.lensed<{ a: { b: number } }>(key).a.b as SpotInternal

    registry.set(key, { a: { b: 7 } })

    const result = compute(spot)
    expect(result).toBe(7)
  })

  it("returns Missing$ for a missing source", () => {
    const key = Symbol()
    const spot = reference.lensed<{ a: { b: number } }>(key).a.b as SpotInternal

    registry.set(key, Missing$)

    const result = compute(spot)
    expect(result).toBe(Missing$)
  })

  it("returns undefined for a missing source when optional", () => {
    const key = Symbol()
    const spot = optional(reference.lensed<{ a: { b: number } }>(key).a.b) as SpotInternal

    registry.set(key, Missing$)

    const result = compute(spot)
    expect(result).toBeUndefined()
  })

  it("throws on assignment", () => {
    const key = Symbol()
    const spot = reference.lensed<{ a: number }>(key)

    // @ts-expect-error - fields are readonly, so this exercises the runtime guard
    const assign = () => (spot.a = reference<number>(key))

    expect(assign).toThrow("Modifying a Reference is not allowed.")
  })
})
