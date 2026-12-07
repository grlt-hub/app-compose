import { describe, expectTypeOf, it } from "vitest"
import type { Spot } from "../definition"
import { reference } from "../reference"

describe("reference.lensed", () => {
  it("exposes each field as a readonly Spot", () => {
    const spot = reference.lensed<{ a: number }>(Symbol())

    expectTypeOf(spot).pick<"a">().toEqualTypeOf<{ readonly a: Spot<number> }>()
  })

  it("hides symbol-keyed fields", () => {
    const key = Symbol()

    const spot = reference.lensed<{ [key]: number }>(Symbol())

    expectTypeOf(spot).not.toHaveProperty(key)
  })
})
