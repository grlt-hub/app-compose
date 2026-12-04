import { is } from "@is"
import { tag, Tag$ } from "@runnable"
import { describe, expect, it } from "vitest"

describe("tag.readonly", () => {
  it("keeps the tag ID and read spot", () => {
    const writable = tag<number>("total")
    const readonly = tag.readonly(writable)

    expect(readonly[Tag$]).toBe(writable[Tag$])
    expect(readonly.value).toBe(writable.value)
  })

  it("returns a writable tag as readonly", () => {
    const writable = tag<number>("total")
    const readonly = tag.readonly(writable)

    expect(is.tag.readonly(readonly)).toBe(true)
    expect(is.tag.writable(writable)).toBe(true)
  })

  it("returns an already-read-only tag as-is", () => {
    const readonly = tag.readonly(tag("total"))

    expect(tag.readonly(readonly)).toBe(readonly)
  })
})
