import {
  createComputer,
  literal,
  optional,
  reference,
  shape,
  type LinkTable,
  type Registry,
  type SpotInternal,
} from "@computable"
import { describe, expect, it, vi } from "vitest"

const link: LinkTable = new Map()
const registry: Registry = new Map()

const { compute, peek } = createComputer({ link, registry })

describe("optional", () => {
  it("does not retain a fallback observed before the source is available", () => {
    const key = Symbol()

    const source = optional(reference<number>(key))
    const value = shape(source, (n) => n ?? 0) as SpotInternal

    const early = peek(value)
    registry.set(key, 42)
    const late = compute(value)

    expect(early).toBe(0)
    expect(late).toBe(42)
  })

  it("keeps the record when only a missing field is optional", () => {
    const key = Symbol()
    const ref = reference<number>(key)

    const spot = shape({ a: literal(1), b: optional(ref) }) as SpotInternal

    const result = compute(spot)

    expect(result).toStrictEqual({ a: 1, b: undefined })
  })

  it("turns a missing read into undefined", () => {
    const spot = optional(reference<number>(Symbol())) as SpotInternal

    const result = compute(spot)

    expect(result).toBeUndefined()
  })

  it("turns a throwing mapper into undefined", () => {
    const source = literal(42)

    const raise = vi.fn<(value: number) => never>().mockThrow(new Error("test"))
    const spot = optional(shape(source, raise)) as SpotInternal

    const result = compute(spot)

    expect(raise).toHaveBeenCalledExactlyOnceWith(42)
    expect(result).toBeUndefined()
  })
})
