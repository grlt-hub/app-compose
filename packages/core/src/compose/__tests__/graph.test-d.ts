import type { GraphNode, ReadonlyMeta } from "@compose"
import type { RunnableMeta } from "@runnable"
import { describe, expectTypeOf, it } from "vitest"

describe("GraphNode", () => {
  it("exposes the runnable kind", () => {
    expectTypeOf<GraphNode>().extract<{ type: "run" }>().toHaveProperty("kind").toEqualTypeOf<"task" | "wire">()
  })

  it("exposes readonly runnable metadata", () => {
    expectTypeOf<GraphNode>().extract<{ type: "run" }>().toHaveProperty("meta").toEqualTypeOf<Readonly<RunnableMeta>>()
  })

  it("exposes readonly seq metadata", () => {
    expectTypeOf<GraphNode>().extract<{ type: "seq" }>().toHaveProperty("meta").toEqualTypeOf<ReadonlyMeta>()
  })

  it("exposes readonly con metadata", () => {
    expectTypeOf<GraphNode>().extract<{ type: "con" }>().toHaveProperty("meta").toEqualTypeOf<ReadonlyMeta>()
  })
})
