import type { GraphNode, ReadonlyMeta } from "@compose"
import type { RunnableMeta } from "@runnable"
import { describe, expectTypeOf, it } from "vitest"

describe("GraphNode", () => {
  it("exposes the kind of a run node", () => {
    expectTypeOf<GraphNode>().extract<{ type: "run" }>().toHaveProperty("kind").toEqualTypeOf<"task" | "wire">()
  })

  it("exposes readonly metadata on a run node", () => {
    expectTypeOf<GraphNode>().extract<{ type: "run" }>().toHaveProperty("meta").toEqualTypeOf<Readonly<RunnableMeta>>()
  })

  it("exposes readonly metadata on a seq node", () => {
    expectTypeOf<GraphNode>().extract<{ type: "seq" }>().toHaveProperty("meta").toEqualTypeOf<ReadonlyMeta>()
  })

  it("exposes readonly metadata on a con node", () => {
    expectTypeOf<GraphNode>().extract<{ type: "con" }>().toHaveProperty("meta").toEqualTypeOf<ReadonlyMeta>()
  })
})
