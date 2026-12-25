import {
  Missing$,
  type Wire,
  Wire$,
  build,
  createComputer,
  literal,
  optional,
  reference,
  shape,
  spot,
  wire,
} from "@computable"
import { describe, expect, it, vi } from "vitest"

const resolveWith = (wire: Wire, shape: unknown) => {
  const { compute } = createComputer({ link: wire[Wire$], registry: new Map() })

  const context = build(shape)

  return compute(context)
}

describe("wire", () => {
  describe("one target", () => {
    it("preserves a promise by reference", () => {
      const value = Promise.resolve(42)

      const target = spot<Promise<number>>("target")
      const link = wire({ source: literal(value), target })

      const result = resolveWith(link, target)

      expect(result).toBe(value)
    })

    it("assembles a context at the target", () => {
      const target = spot<{ id: number; name: string }>("target")
      const link = wire({ source: { id: literal(1), name: literal("Ada") }, target })

      const result = resolveWith(link, target)

      expect(result).toStrictEqual({ id: 1, name: "Ada" })
    })

    it("resolves a missing optional source to undefined", () => {
      const ref = reference<number>(Symbol())
      const target = spot<number | undefined>("target")

      const link = wire({ source: optional(ref), target })

      const result = resolveWith(link, target)

      expect(result).toBeUndefined()
    })
  })

  describe("structured targets", () => {
    const a = spot<number>("a")
    const b = spot<string>("b")

    it("resolves independent fields even when a sibling is missing", () => {
      const ref = reference<string>(Symbol())

      const link = wire({ source: { b: ref, a: literal(42) }, target: { a, b } })

      const result = resolveWith(link, { a, b: optional(b) })

      expect(result).toStrictEqual({ a: 42, b: undefined })
    })

    it("requires the whole input of an explicit shape", () => {
      const ref = reference<string>(Symbol())

      const source = shape({ a: literal(42), b: ref })
      const link = wire({ source, target: { a, b } })

      const result = resolveWith(link, a)

      expect(result).toBe(Missing$)
    })

    it("selects only the fields named by the target", () => {
      const ref = reference<string>(Symbol())
      const source = { a: literal(42), b: ref }

      const link = wire({ source, target: { a } })

      const result = resolveWith(link, a)

      expect(result).toBe(42)
    })

    it("projects nested tuple positions from a single Spot", () => {
      const source = literal({ pair: [42, "Ada"], extra: true })
      const link = wire({ source, target: { pair: [a, b] } })

      const result = resolveWith(link, [a, b])

      expect(result).toStrictEqual([42, "Ada"])
    })

    it("pairs tuple entries independently", () => {
      const ref = reference<string>(Symbol())

      const link = wire({ source: [literal(42), ref], target: [a, b] })

      const result = resolveWith(link, a)

      expect(result).toBe(42)
    })

    it("skips evaluating source during construction", () => {
      const fn = vi.fn((n: number) => ({ a: n }))

      wire({ source: shape(literal(42), fn), target: { a } })

      expect(fn).not.toHaveBeenCalled()
    })

    it("shares a mapper across selected fields", () => {
      const fn = vi.fn((n: number) => ({ a: n, b: String(n) }))

      const source = shape(literal(42), fn)
      const link = wire({ source, target: { a, b } })

      const result = resolveWith(link, { a, b })

      expect(result).toStrictEqual({ a: 42, b: "42" })
      expect(fn).toHaveBeenCalledTimes(1)
    })
  })

  describe("invalid targets", () => {
    it("rejects mismatched tuple lengths", () => {
      const source = [literal(1), literal(2)]
      const target = [spot<number>("target")]

      const create = () => wire({ source, target })

      expect(create).toThrow('Invalid Wire at "target": tuples must have the same length.')
    })

    it("identifies the second occurrence of a repeated target", () => {
      const id = spot<number>("id")
      const source = literal({ first: 1, rest: [{ id: 2 }] })

      const create = () => wire({ source, target: { first: id, rest: [{ id }] } })

      expect(create).toThrow('Invalid Wire at "target.rest.0.id": duplicate target.')
    })

    it("rejects a read-only view", () => {
      const target = spot.readonly(spot<number>("target"))

      // @ts-expect-error - exercise runtime validation on a read-only target
      const create = () => wire({ source: literal(1), target })

      expect(create).toThrow('Invalid Wire at "target": the Spot is read-only.')
    })

    it("identifies an invalid nested target", () => {
      const source = literal({ count: 1 })

      // @ts-expect-error - exercise runtime validation on a non-tag leaf
      const create = () => wire({ source, target: { count: 42 } })

      expect(create).toThrow('Invalid Wire at "target.count": expected a Spot, array, or record, got 42.')
    })
  })
})
