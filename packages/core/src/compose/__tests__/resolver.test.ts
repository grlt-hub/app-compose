import {
  type Spot,
  Spot$,
  type SpotInternal,
  type SpotKind,
  Target$,
  Wire$,
  build,
  literal,
  optional,
  reference,
  shape,
  spot,
  wire,
} from "@computable"
import { describe, expect, it, vi } from "vitest"
import { createResolver } from "../resolver"

describe("resolve", () => {
  const resolve = createResolver(new Map(), new Map())

  describe("a literal", () => {
    it("has no dependencies", () => {
      const spot = literal(42) as SpotInternal

      const result = resolve(spot)

      const expected = { type: "signature", required: new Set(), optional: new Set(), refchain: new Set() }
      expect(result).toStrictEqual(expected)
    })
  })

  describe("a reference", () => {
    it("is required by default", () => {
      const id = Symbol()
      const spot = reference(id)

      const result = resolve(spot)

      expect(result).toMatchObject({ required: new Set([id]), optional: new Set() })
    })

    it("moves to the optional set when wrapped", () => {
      const id = Symbol()
      const spot = optional(reference(id)) as SpotInternal

      const result = resolve(spot)

      expect(result).toMatchObject({ required: new Set(), optional: new Set([id]) })
    })
  })

  describe("a context", () => {
    it("collects required references in a nested record", () => {
      const a = Symbol()
      const b = Symbol()

      const spot = build({ a: reference(a), nested: { b: reference(b) } })

      const result = resolve(spot)

      expect(result).toHaveProperty("required", new Set([a, b]))
    })

    it("separates required and optional references in an array", () => {
      const a = Symbol()
      const b = Symbol()

      const spot = build([reference(a), optional(reference(b))])

      const result = resolve(spot)

      expect(result).toMatchObject({ required: new Set([a]), optional: new Set([b]) })
    })

    it("makes all references optional when the whole context is optional", () => {
      const a = Symbol()
      const b = Symbol()

      const context = build({ a: reference(a), b: optional(reference(b)) })
      const spot = optional(context) as SpotInternal

      const result = resolve(spot)

      expect(result).toMatchObject({ required: new Set(), optional: new Set([a, b]) })
    })

    it("keeps a shared reference required when one occurrence is optional", () => {
      const id = Symbol()
      const shared = shape(reference<number>(id))

      const input = build([shared, optional(shared)])

      expect(resolve(input)).toMatchObject({ required: new Set([id]), optional: new Set() })
    })
  })

  describe("a mapped Spot", () => {
    it("skips the mapper", () => {
      const fn = vi.fn((n: number) => n)
      const spot = shape(literal(42), fn) as SpotInternal

      resolve(spot)

      expect(fn).not.toHaveBeenCalled()
    })
  })

  describe("a wired link", () => {
    const a = spot<number>("a") as SpotKind.Link
    const b = spot<number>("b") as SpotKind.Link
    const source = reference<number>(Symbol())

    it("follows every link in a chain", () => {
      const link = wire({ source: [b, source], target: [a, b] })
      const resolve = createResolver(link[Wire$], new Map())

      const result = resolve(a)

      expect(result).toHaveProperty("refchain", new Set([a[Target$], b[Target$]]))
    })

    it("keeps the cached source independent of its consumer", () => {
      const link = wire({ source: [b, source], target: [a, b] })
      const resolve = createResolver(link[Wire$], new Map())

      const result = (resolve(a), resolve(b))

      expect(result).toHaveProperty("refchain", new Set([b[Target$]]))
    })

    it("keeps the links of an optional record", () => {
      const link = wire({ source: [source, literal(1)], target: [a, b] })
      const context = optional(shape({ a, b })) as SpotInternal
      const resolve = createResolver(link[Wire$], new Map())

      const result = resolve(context)

      expect(result).toHaveProperty("refchain", new Set([a[Target$], b[Target$]]))
    })
  })

  describe("an unwired link", () => {
    const input = spot<number>("input") as SpotKind.Link
    const id = Symbol()
    const source = reference<number>(id)

    it("requires its own target", () => {
      const result = resolve(input)

      const required = new Set([input[Target$]])
      expect(result).toStrictEqual({ type: "signature", required: required, optional: new Set(), refchain: new Set() })
    })

    it("keeps both dependencies when the whole shape is optional", () => {
      const record = shape({ source, input })
      const context = optional(record) as SpotInternal

      const result = resolve(context)

      expect(result).toMatchObject({ required: new Set(), optional: new Set([id, input[Target$]]) })
    })

    it("keeps the sibling required when only the link is optional", () => {
      const context = shape({ source, input: optional(input) }) as SpotInternal

      const result = resolve(context)

      expect(result).toMatchObject({ required: new Set([id]), optional: new Set([input[Target$]]) })
    })
  })

  describe("an invalid shape", () => {
    it("reports a raw value even when the shape is optional", () => {
      const source = build({ a: 42 })
      const context = optional(source) as SpotInternal

      const result = resolve(context)

      expect(result).toStrictEqual({ type: "invalid-shape", value: 42, path: [] })
    })
  })

  describe("a cyclic dependency", () => {
    it("reports a cycle even when the link is optional", () => {
      const a = spot<number>("a") as SpotKind.Link
      const b = spot<number>("b") as SpotKind.Link

      const link = wire({ source: [b, a], target: [a, b] })
      const context = optional(a) as SpotInternal
      const resolveLink = createResolver(link[Wire$], new Map())

      const result = resolveLink(context)

      const path = [a[Target$], b[Target$]]
      expect(result).toStrictEqual({ type: "cyclic-dependency", ref: a[Target$], path })
    })

    it("identifies the repeated shape without a link", () => {
      const source: Spot<unknown>[] = []

      const computed = shape(source) as SpotKind.Computation
      const recomputed = shape(computed)

      source.push(recomputed)

      const result = resolve(computed)

      expect(result).toStrictEqual({ type: "cyclic-dependency", ref: computed[Target$], path: [] })
    })
  })

  describe("an invalid Spot", () => {
    it("reports an unknown kind", () => {
      const spot = { [Spot$]: "unknown" } as unknown as SpotInternal

      const result = resolve(spot)

      expect(result).toStrictEqual({ type: "invalid-shape", value: spot, path: [] })
    })
  })
})
