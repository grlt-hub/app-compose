import { literal, optional, shape, spot, wire } from "@computable"
import { is } from "@is"
import { createTask } from "@runnable"
import { describe, expect, it } from "vitest"

const writable = spot<number>("writable")
const readonly = spot.readonly(writable)

const task = createTask({ meta: { name: "task" }, run: { fn: () => null } })
const link = wire({ source: literal(1), target: writable })

describe("is.tag", () => {
  it("accepts a writable link", () => {
    expect(is.tag(writable)).toBe(true)
  })

  it("rejects a read-only view", () => {
    expect(is.tag(readonly)).toBe(false)
  })
})

describe("is.runnable", () => {
  it("accepts a task", () => {
    expect(is.runnable(task)).toBe(true)
  })

  it("rejects a wire", () => {
    expect(is.runnable(link)).toBe(false)
  })

  it("rejects a plain object", () => {
    expect(is.runnable({})).toBe(false)
  })
})

describe("is.task", () => {
  it("accepts a task", () => {
    expect(is.task(task)).toBe(true)
  })

  it("rejects a wire", () => {
    expect(is.task(link)).toBe(false)
  })

  it("rejects a non-object", () => {
    expect(is.task(1)).toBe(false)
  })

  it("rejects a plain object", () => {
    expect(is.task({})).toBe(false)
  })
})

describe("is.wire", () => {
  it("accepts a wire", () => {
    expect(is.wire(link)).toBe(true)
  })

  it("rejects a task", () => {
    expect(is.wire(task)).toBe(false)
  })

  it("rejects a non-object", () => {
    expect(is.wire(1)).toBe(false)
  })

  it("rejects a plain object", () => {
    expect(is.wire({})).toBe(false)
  })
})

describe("is.spot", () => {
  const source = createTask({ meta: { name: "source" }, run: { fn: () => ({ value: 1 }) } })

  it.each([
    { kind: "literal", value: literal(1) },
    { kind: "shape", value: shape(literal(1), (value) => value + 1) },
    { kind: "optional", value: optional(literal(1)) },
    { kind: "tag", value: writable },
    { kind: "read-only view", value: readonly },
    { kind: "task result", value: source.result },
    { kind: "task result field", value: source.result.value },
  ])("accepts a $kind Spot", ({ value }) => {
    expect(is.spot(value)).toBe(true)
  })

  it("rejects a non-object", () => {
    expect(is.spot(1)).toBe(false)
  })

  it("rejects a plain object", () => {
    expect(is.spot({})).toBe(false)
  })
})
