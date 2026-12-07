import { is } from "@is"
import { tag, Tag$ } from "@runnable"
import { describe, expect, it } from "vitest"

describe("tag.readonly", () => {
  const writable = tag<number>("total")
  const readonly = tag.readonly(writable)

  it("returns a read-only tag", () => {
    expect(is.tag.readonly(readonly)).toBe(true)
  })

  it("keeps the tag's id", () => {
    expect(readonly[Tag$]).toBe(writable[Tag$])
  })

  it("keeps the tag's value Spot", () => {
    expect(readonly.value).toBe(writable.value)
  })

  it("leaves the source tag writable", () => {
    expect(is.tag.writable(writable)).toBe(true)
  })

  it("returns a read-only tag as is", () => {
    expect(tag.readonly(readonly)).toBe(readonly)
  })
})
