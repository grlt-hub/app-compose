import { describe, expect, it, vi } from "vitest"
import { createComputer } from "../computer"
import { Optional$, type SpotInternal } from "../definition"
import { optional } from "../optional"
import { reference } from "../reference"
import { shape } from "../shape"

const registry = new Map<symbol, unknown>()
const { compute } = createComputer(registry)

describe("optional", () => {
  it("marks the Spot optional", () => {
    const spot = optional(reference<number>(Symbol())) as SpotInternal

    expect(spot[Optional$]).toBe(true)
  })

  it("turns a missing read into undefined", () => {
    const spot = optional(reference<number>(Symbol())) as SpotInternal

    const result = compute(spot)

    expect(result).toBeUndefined()
  })

  it("turns a throwing mapper into undefined", () => {
    const key = Symbol()
    const raise = vi.fn<(value: number) => never>().mockThrow(new Error("test"))
    const spot = optional(shape(reference<number>(key), raise)) as SpotInternal

    registry.set(key, 42)
    const result = compute(spot)

    expect(raise).toHaveBeenCalledExactlyOnceWith(42)
    expect(result).toBeUndefined()
  })
})
