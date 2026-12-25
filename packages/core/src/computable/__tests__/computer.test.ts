import {
  BrokenLink$,
  type LinkTable,
  Missing$,
  type Registry,
  Spot$,
  type SpotInternal,
  type SpotKind,
  Target$,
  build,
  createComputer,
  literal,
  optional,
  reference,
  shape,
  spot,
} from "@computable"
import { AmbiguousSourceError, DependencyCycleError, InvalidShapeError, RecursiveReadError } from "@error"
import { describe, expect, it, vi } from "vitest"

const link: LinkTable = new Map()
const registry: Registry = new Map()

const { compute, peek } = createComputer({ link, registry })

describe("peek", () => {
  it("reuses a computed value by reference", () => {
    const spot = shape({ value: literal(1) }) as SpotInternal
    const value = compute(spot)

    const result = peek(spot)

    expect(result).toBe(value)
  })

  it("reads a shared shape twice without a cycle", () => {
    const shared = shape(literal(42))
    const context = build([shared, shared])

    const result = peek(context)

    expect(result).toStrictEqual([42, 42])
  })

  it("rejects a cycle through an optional link", () => {
    const a = spot<number>("a") as SpotKind.Link
    const b = spot<number>("b") as SpotKind.Link

    const link = new Map().set(a[Target$], b).set(b[Target$], a)
    const { peek } = createComputer({ link, registry: new Map() })

    const context = optional(a) as SpotInternal

    expect(() => peek(context)).toThrow(DependencyCycleError)
  })
})

describe("compute", () => {
  describe("a literal", () => {
    it("returns its value", () => {
      const spot = literal(42) as SpotInternal

      const result = compute(spot)

      expect(result).toBe(42)
    })
  })

  describe("a reference", () => {
    it("returns the registry value", () => {
      const key = Symbol()
      const spot = reference(key)

      registry.set(key, 42)

      const result = compute(spot)

      expect(result).toBe(42)
    })
  })

  describe("an optional link", () => {
    const target = spot<number>("target") as SpotKind.Link
    const context = optional(target) as SpotInternal

    it("returns undefined without a source", () => {
      const result = compute(context)

      expect(result).toBeUndefined()
    })

    it("rejects an ambiguous source", () => {
      const link: LinkTable = new Map([[target[Target$], BrokenLink$]])
      const { compute } = createComputer({ link, registry: new Map() })

      expect(() => compute(context)).toThrow(AmbiguousSourceError)
    })
  })

  describe("a context", () => {
    it("reads a nested record", () => {
      const key = Symbol()
      const spot = build({ a: { b: reference(key) } })

      registry.set(key, 42)

      const result = compute(spot)

      expect(result).toStrictEqual({ a: { b: 42 } })
    })

    it("reads a nested array", () => {
      const key = Symbol()
      const spot = build({ a: [reference(key), reference(key)] })

      registry.set(key, 42)

      const result = compute(spot)

      expect(result).toStrictEqual({ a: [42, 42] })
    })

    it("ignores symbol-keyed fields", () => {
      const key = Symbol()
      const spot = build({ [key]: literal(0), value: literal(42) })

      const result = compute(spot)

      expect(result).toStrictEqual({ value: 42 })
    })

    it("ignores non-enumerable fields", () => {
      const context = Object.defineProperty({ value: literal(42) }, "hidden", { value: 0 })
      const spot = build(context)

      const result = compute(spot)

      expect(result).toStrictEqual({ value: 42 })
    })

    it("returns Missing$ for a read without a registry entry", () => {
      const spot = build({ a: reference(Symbol()) })

      const result = compute(spot)

      expect(result).toBe(Missing$)
    })

    it("returns Missing$ for a missing read", () => {
      const key = Symbol()
      const spot = build({ a: reference(key) })

      registry.set(key, Missing$)

      const result = compute(spot)

      expect(result).toBe(Missing$)
    })

    it("stops at the first missing array item", () => {
      const fn = vi.fn(() => 0)
      const spot = build([reference(Symbol()), shape(literal(42), fn)])

      const result = compute(spot)

      expect(result).toBe(Missing$)
      expect(fn).not.toHaveBeenCalled()
    })

    it("throws on a raw value", () => {
      const spot = build({ a: 42 })

      expect(() => compute(spot)).toThrow(InvalidShapeError)
    })
  })

  describe("an optional context", () => {
    it("returns undefined for a read without a registry entry", () => {
      const spot = optional(build({ a: reference(Symbol()) })) as SpotInternal

      const result = compute(spot)

      expect(result).toBeUndefined()
    })

    it("returns undefined for a missing read", () => {
      const key = Symbol()
      const spot = optional(build({ a: reference(key) })) as SpotInternal

      registry.set(key, Missing$)

      const result = compute(spot)

      expect(result).toBeUndefined()
    })
  })

  describe("a mapped Spot", () => {
    it("rejects a recursive read from the same computer", () => {
      const other = literal(42) as SpotInternal
      const spot = shape(literal(1), () => peek(other)) as SpotInternal

      expect(() => compute(spot)).toThrow(RecursiveReadError)
    })

    it("applies the mapper", () => {
      const spot = shape(literal<number>(42), (value) => ({ x: value * 2 })) as SpotInternal

      const result = compute(spot)

      expect(result).toStrictEqual({ x: 84 })
    })

    it("reuses a shared result even when it is undefined", () => {
      const fn = vi.fn(() => undefined)

      const shared = shape(literal(1), fn)
      const spot = build([shared, shared])

      const result = compute(spot)

      expect(result).toStrictEqual([undefined, undefined])
      expect(fn).toHaveBeenCalledTimes(1)
    })
  })

  describe("an invalid Spot", () => {
    it("rejects an unknown kind", () => {
      const spot = { [Spot$]: "unknown" } as unknown as SpotInternal

      expect(() => compute(spot)).toThrow(InvalidShapeError)
    })
  })
})
