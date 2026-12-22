import {
  createComputer,
  Missing$,
  optional,
  reference,
  type LinkTable,
  type Registry,
  type SpotInternal,
} from "@computable"
import { ReadonlySpotError } from "@error"
import { describe, expect, it } from "vitest"

const link: LinkTable = new Map()
const registry: Registry = new Map()

const { compute } = createComputer({ link, registry })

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

    expect(assign).toThrow(ReadonlySpotError)
  })
})
