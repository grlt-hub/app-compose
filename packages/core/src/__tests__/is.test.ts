import { literal, optional, shape } from "@computable"
import { is } from "@is"
import { createTask, createWire, tag } from "@runnable"
import { describe, expect, it } from "vitest"

const writable = tag<number>("total")
const readonly = tag.readonly(writable)

const task = createTask({ meta: { name: "task" }, run: { fn: () => null } })
const wire = createWire({ meta: { name: "wire" }, source: literal(1), target: writable })

describe("is.tag", () => {
  it("accepts a writable tag", () => {
    expect(is.tag(writable)).toBe(true)
  })

  it("accepts a read-only tag", () => {
    expect(is.tag(readonly)).toBe(true)
  })

  it("rejects a non-object", () => {
    expect(is.tag(1)).toBe(false)
  })

  it("rejects a plain object", () => {
    expect(is.tag({})).toBe(false)
  })
})

describe("is.tag.writable", () => {
  it("accepts a writable tag", () => {
    expect(is.tag.writable(writable)).toBe(true)
  })

  it("rejects a read-only tag", () => {
    expect(is.tag.writable(readonly)).toBe(false)
  })
})

describe("is.tag.readonly", () => {
  it("accepts a read-only tag", () => {
    expect(is.tag.readonly(readonly)).toBe(true)
  })

  it("rejects a writable tag", () => {
    expect(is.tag.readonly(writable)).toBe(false)
  })
})

describe("is.runnable", () => {
  it("accepts a task", () => {
    expect(is.runnable(task)).toBe(true)
  })

  it("accepts a wire", () => {
    expect(is.runnable(wire)).toBe(true)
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
    expect(is.task(wire)).toBe(false)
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
    expect(is.wire(wire)).toBe(true)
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
    { kind: "tag value", value: writable.value },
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
