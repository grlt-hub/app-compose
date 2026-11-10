import type { Runnable, RunnableMeta } from "@runnable"
import { describe, expectTypeOf, it } from "vitest"

describe("Runnable", () => {
  it("exposes readonly metadata", () => {
    expectTypeOf<Runnable>().toHaveProperty("meta").toEqualTypeOf<Readonly<RunnableMeta>>()
  })
})
