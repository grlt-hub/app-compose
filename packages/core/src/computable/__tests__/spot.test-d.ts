import { type Spot, spot } from "@computable"
import { describe, expectTypeOf, it } from "vitest"

describe("spot", () => {
  const source = spot<string>("source")

  it("keeps the link type when the value defaults to never", () => {
    const result = spot("input")

    expectTypeOf(result).not.toBeNever()
  })

  it("allows reading a string as a string or number", () => {
    expectTypeOf(source).toExtend<Spot<string | number>>()
  })

  it("rejects widening a writable link", () => {
    const target = spot<string | number>("target")

    expectTypeOf(source).not.toExtend<typeof target>()
  })

  it("rejects widening a link with projected fields", () => {
    const narrow = spot<{ id: string }>("narrow")
    const wide = spot<{ id: string | number }>("wide")

    expectTypeOf(narrow).not.toExtend<typeof wide>()
  })

  it("exposes nested fields as Spots", () => {
    const state = spot<{ user: { id: number } }>("state")

    expectTypeOf(state.user.id).toEqualTypeOf<Spot<number>>()
  })

  it("exposes optional fields as Spots", () => {
    const state = spot<{ user: { id?: number } }>("state")

    expectTypeOf(state.user.id).toEqualTypeOf<Spot<number | undefined>>()
  })
})

describe("spot.readonly", () => {
  it("preserves field access", () => {
    const source = spot<{ id: number }>("source")

    const result = spot.readonly(source)

    expectTypeOf(result.id).toEqualTypeOf<Spot<number>>()
  })

  it("cannot be used as a link", () => {
    const source = spot<string>("source")

    const result = spot.readonly(source)

    expectTypeOf(result).not.toExtend<typeof source>()
  })
})
