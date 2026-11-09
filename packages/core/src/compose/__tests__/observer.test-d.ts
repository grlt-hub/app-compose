import type { ComposeEvent, ComposeObserver, ComposerMeta, Scope } from "@compose"
import type { Runnable, Task, Wire } from "@runnable"
import { describe, expectTypeOf, it } from "vitest"

describe("observer", () => {
  describe("ComposeObserver", () => {
    it("receives a readonly meta path", () => {
      type Expected = (event: ComposeEvent, path: readonly Readonly<ComposerMeta>[]) => void

      expectTypeOf<ComposeObserver>().toEqualTypeOf<Expected>()
    })
  })

  describe("ComposeEvent", () => {
    it("narrows a run node to its runnable", () => {
      expectTypeOf<ComposeEvent>().extract<{ node: "run" }>().toHaveProperty("runnable").toExtend<Runnable>()
    })

    it("run node is specific", () => {
      expectTypeOf<ComposeEvent>()
        .extract<{ node: "run" }>()
        .toHaveProperty("runnable")
        .extract<{ kind: "task" }>()
        .toExtend<Task<unknown>>()

      expectTypeOf<ComposeEvent>()
        .extract<{ node: "run" }>()
        .toHaveProperty("runnable")
        .extract<{ kind: "wire" }>()
        .toExtend<Wire>()
    })

    it("narrows a container node to its meta", () => {
      expectTypeOf<ComposeEvent>()
        .extract<{ node: "seq" | "con" }>()
        .toHaveProperty("meta")
        .toEqualTypeOf<Readonly<ComposerMeta> | undefined>()
    })

    it("provides scope access", () => {
      expectTypeOf<ComposeEvent>().toHaveProperty("scope").toEqualTypeOf<Scope>()
    })
  })
})
