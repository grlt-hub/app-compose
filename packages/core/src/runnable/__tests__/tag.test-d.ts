import { tag, type ReadonlyTag, type Tag } from "@runnable"
import { describe, expectTypeOf, it } from "vitest"

describe("Tag", () => {
  const label = tag<string>("label")

  it("extends a read-only tag of a wider value", () => {
    expectTypeOf(label).toExtend<ReadonlyTag<string | number>>()
  })

  it("rejects a writable tag of a wider value", () => {
    expectTypeOf(label).not.toExtend<Tag<string | number>>()
  })
})
