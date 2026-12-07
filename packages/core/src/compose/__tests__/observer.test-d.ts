import type { ComposeEvent, ComposeNode, ComposeObserver, ReadonlyMeta, Scope } from "@compose"
import type { Runnable } from "@runnable"
import { describe, expectTypeOf, it } from "vitest"

describe("ComposeObserver", () => {
  it("receives a readonly node path", () => {
    expectTypeOf<ComposeObserver>().parameter(1).toEqualTypeOf<readonly ComposeNode.Any[]>()
  })
})

describe("ComposeEvent", () => {
  it("narrows run events to run nodes", () => {
    expectTypeOf<ComposeEvent>().extract<{ type: "run" }>().toHaveProperty("node").toEqualTypeOf<ComposeNode.Run>()
  })

  it("narrows seq events to seq nodes", () => {
    expectTypeOf<ComposeEvent>().extract<{ type: "seq" }>().toHaveProperty("node").toEqualTypeOf<ComposeNode.Seq>()
  })

  it("narrows con events to con nodes", () => {
    expectTypeOf<ComposeEvent>().extract<{ type: "con" }>().toHaveProperty("node").toEqualTypeOf<ComposeNode.Con>()
  })

  it("exposes the scope", () => {
    expectTypeOf<ComposeEvent>().toHaveProperty("scope").toEqualTypeOf<Scope>()
  })
})

describe("ComposeNode", () => {
  it("exposes the runnable of a run node", () => {
    expectTypeOf<ComposeNode.Run>().toHaveProperty("runnable").toEqualTypeOf<Runnable>()
  })

  it("exposes a readonly type and metadata on a seq node", () => {
    type Expected = { readonly type: "seq"; readonly meta: ReadonlyMeta }

    expectTypeOf<ComposeNode.Seq>().pick<"type" | "meta">().toEqualTypeOf<Expected>()
  })

  it("exposes a readonly type and metadata on a con node", () => {
    type Expected = { readonly type: "con"; readonly meta: ReadonlyMeta }

    expectTypeOf<ComposeNode.Con>().pick<"type" | "meta">().toEqualTypeOf<Expected>()
  })
})
