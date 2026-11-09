import type { ComposeEvent, ComposeNode, ComposeObserver, ReadonlyMeta, Scope } from "@compose"
import type { Runnable } from "@runnable"
import { describe, expectTypeOf, it } from "vitest"

describe("observer", () => {
  describe("ComposeObserver", () => {
    it("receives a readonly node path", () => {
      type Expected = readonly ComposeNode.Any[]

      expectTypeOf<ComposeObserver>().parameter(1).toEqualTypeOf<Expected>()
    })
  })

  describe("ComposeEvent", () => {
    it("narrows run events to run nodes", () => {
      expectTypeOf<ComposeEvent>().extract<{ type: "run" }>().toHaveProperty("node").toEqualTypeOf<ComposeNode.Run>()

      expectTypeOf<ComposeNode.Run>().toHaveProperty("runnable").toEqualTypeOf<Runnable>()
    })

    it("narrows seq events to readonly seq nodes with metadata", () => {
      type Expected = { readonly type: "seq"; readonly meta: ReadonlyMeta }

      expectTypeOf<ComposeEvent>().extract<{ type: "seq" }>().toHaveProperty("node").toEqualTypeOf<ComposeNode.Seq>()
      expectTypeOf<ComposeNode.Seq>().pick<"type" | "meta">().toEqualTypeOf<Expected>()
    })

    it("narrows con events to readonly con nodes with metadata", () => {
      type Expected = { readonly type: "con"; readonly meta: ReadonlyMeta }

      expectTypeOf<ComposeEvent>().extract<{ type: "con" }>().toHaveProperty("node").toEqualTypeOf<ComposeNode.Con>()
      expectTypeOf<ComposeNode.Con>().pick<"type" | "meta">().toEqualTypeOf<Expected>()
    })

    it("provides scope access", () => {
      expectTypeOf<ComposeEvent>().toHaveProperty("scope").toEqualTypeOf<Scope>()
    })
  })
})
