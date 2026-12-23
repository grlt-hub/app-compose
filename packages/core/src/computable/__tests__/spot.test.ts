import { Spot$, type SpotInternal, type SpotKind, Target$, createComputer, literal, shape, spot } from "@computable"
import { describe, expect, it } from "vitest"

describe("spot", () => {
  it("caches the same value under each link in a chain", () => {
    const a = spot<number[]>("a") as SpotKind.Link
    const b = spot<number[]>("b") as SpotKind.Link

    const source = shape([literal(1)]) as SpotInternal

    const link = new Map().set(a[Target$], b).set(b[Target$], source)
    const registry = new Map()

    const { compute } = createComputer({ link, registry })

    const result = compute(a)

    expect(result).toStrictEqual([1])

    expect(registry.get(a[Target$])).toBe(result)
    expect(registry.get(b[Target$])).toBe(result)
  })
})

describe("spot.readonly", () => {
  it("peeks without caching the link or its source", () => {
    const source = spot<number>("source") as SpotKind.Link
    const readonly = spot.readonly(source) as SpotInternal<number>
    const value = shape(literal(21), (n) => n * 2) as SpotInternal

    const link = new Map().set(source[Target$], value)
    const registry = new Map()

    const { peek } = createComputer({ link, registry })

    const result = peek(readonly)

    expect(result).toBe(42)
    expect(registry.size).toBe(0)
  })

  it("removes the binding capability from the view only", () => {
    const source = spot<number>("source")
    const readonly = spot.readonly(source)

    expect(readonly[Spot$]).not.toBe("link")
  })
})
