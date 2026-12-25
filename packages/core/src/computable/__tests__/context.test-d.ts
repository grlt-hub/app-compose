import type { ContextToSpot, Spot, SpotToContext, SpotValue } from "@computable"
import { describe, expectTypeOf, it } from "vitest"

describe("ContextToSpot", () => {
  describe("for a primitive", () => {
    it("requires a Spot", () => {
      expectTypeOf<ContextToSpot<number>>().toEqualTypeOf<Spot<number>>()
    })

    it("rejects a bare value", () => {
      expectTypeOf<number>().not.toExtend<ContextToSpot<number>>()
    })
  })

  describe("for a union", () => {
    type Result = ContextToSpot<{ a: number | string }>

    it("accepts a Spot of the whole union", () => {
      expectTypeOf<{ a: Spot<number | string> }>().toExtend<Result>()
    })

    it("accepts a Spot of one member", () => {
      expectTypeOf<{ a: Spot<number> }>().toExtend<Result>()
      expectTypeOf<{ a: Spot<string> }>().toExtend<Result>()
    })

    it("keeps a primitive union in one Spot", () => {
      expectTypeOf<ContextToSpot<boolean>>().toEqualTypeOf<Spot<boolean>>()
      expectTypeOf<ContextToSpot<"a" | "b">>().toEqualTypeOf<Spot<"a" | "b">>()
    })
  })

  describe("for a record", () => {
    it("accepts a Spot at any nesting level", () => {
      type Shape = { a: { b: [number, string] } }
      type Result = ContextToSpot<Shape>

      expectTypeOf<Spot<Shape>>().toExtend<Result>()
      expectTypeOf<{ a: Spot<{ b: [number, string] }> }>().toExtend<Result>()
      expectTypeOf<{ a: { b: Spot<[number, string]> } }>().toExtend<Result>()
      expectTypeOf<{ a: { b: [Spot<number>, Spot<string>] } }>().toExtend<Result>()
    })

    it("traverses a class instance", () => {
      // oxfmt-ignore
      class TestClass { value = 1 }

      expectTypeOf<Spot<TestClass> | { value: Spot<number> }>().toExtend<ContextToSpot<TestClass>>()
    })
  })

  describe("for a tuple", () => {
    it("accepts a Spot per item", () => {
      type Result = ContextToSpot<[number, string, "a"]>

      expectTypeOf<Spot<[number, string, "a"]>>().toExtend<Result>()
      expectTypeOf<[Spot<number>, Spot<string>, Spot<"a">]>().toExtend<Result>()
    })

    it("accepts a readonly tuple", () => {
      type Result = ContextToSpot<readonly [a: string, b: number]>

      expectTypeOf<Spot<[a: string, b: number]>>().toExtend<Result>()
      expectTypeOf<Spot<readonly [a: string, b: number]>>().toExtend<Result>()
      expectTypeOf<[Spot<string>, Spot<number>]>().toExtend<Result>()
    })
  })
})

describe("SpotToContext", () => {
  it("matches SpotValue for a generic Spot", () => {
    const contextToValue = <S extends Spot<unknown>>(source: Spot<SpotToContext<S>>): Spot<SpotValue<S>> => source
    const valueToContext = <S extends Spot<unknown>>(source: Spot<SpotValue<S>>): Spot<SpotToContext<S>> => source

    expectTypeOf(contextToValue<Spot<number>>).returns.toEqualTypeOf<Spot<number>>()
    expectTypeOf(valueToContext<Spot<number>>).returns.toEqualTypeOf<Spot<number>>()
  })
})
