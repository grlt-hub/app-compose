import { compose, Node$, type ComposeNode } from "@compose"
import { build, literal, optional, shape, spot, Target$, wire, type SpotKind } from "@computable"
import { DuplicateRunnableError, UnsatisfiedDependencyError, UnusedLinkError, type AppComposeError } from "@error"
import { createTask } from "@runnable"
import { identity } from "@shared"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createAnalyzer } from "../analyzer"
import { createGuard } from "../guard"

const handler = { error: vi.fn<(error: AppComposeError) => void>(), warn: vi.fn<(error: AppComposeError) => void>() }
const check = createGuard(handler)

const guard = (root: ComposeNode.Any) => check(root, createAnalyzer(root))

beforeEach(() => (handler.error.mockClear(), handler.warn.mockClear()))

describe("guard", () => {
  const input = spot<number>("input")
  const reader = createTask({ meta: { name: "reader" }, run: { context: input, fn: identity } })
  const producer = createTask({ meta: { name: "producer" }, run: { fn: () => 42 } })

  describe("duplicate", () => {
    const link = wire({ source: literal(1), target: input })

    it("reports a repeated task once for all its outputs", () => {
      const app = compose().step(producer).step(producer)

      guard(app[Node$])

      expect(handler.error).toHaveBeenCalledExactlyOnceWith(expect.any(DuplicateRunnableError))
    })

    it("names the repeated task in a concurrent group", () => {
      const app = compose().step([producer, producer])

      guard(app[Node$])

      const expected = expect.objectContaining({ path: "Seq > #1 Con > #2 Task[producer]" })
      expect(handler.error).toHaveBeenCalledWith(expected)
    })

    it("names the target bound by two presets without a reader", () => {
      const other = wire({ source: literal(2), target: input })

      const a = compose().link(link)
      const b = compose().link(other)
      const app = compose().step([a, b])

      expect(() => app.guard()).toThrow("Multiple sources for Spot[input].")
    })
  })

  describe("unsatisfied", () => {
    const link = wire({ source: producer.result, target: input })

    it("reports an unwired input", () => {
      const app = compose().step(reader)

      expect(() => app.guard()).toThrow(UnsatisfiedDependencyError)
    })

    it("names the consumer and the missing producer through a link", () => {
      const preset = compose().meta({ name: "Layout" }).link(link).step(reader)
      const app = compose().meta({ name: "MyApp" }).step(preset)

      const message =
        "Dependencies unavailable at Seq[MyApp] > #1 Seq[Layout] > #1 Task[reader]: Task[producer]::result."
      expect(() => app.guard()).toThrow(message)
    })

    it("lists only the missing dependencies", () => {
      const a = spot<number>("a") as SpotKind.Link
      const b = spot<number>("b") as SpotKind.Link
      const context = [a, b, producer.result]
      const task = createTask({ meta: { name: "task" }, run: { context, fn: identity } })

      const app = compose().step(producer).step(task)

      guard(app[Node$])

      const expected = expect.objectContaining({ missing: [a[Target$], b[Target$]] })
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(expected)
    })

    it("rejects a read from a concurrent sibling", () => {
      const app = compose.concurrent().link(link).branch(producer).branch(reader)

      expect(() => app.guard()).toThrow(UnsatisfiedDependencyError)
    })

    it("keeps the enclosing sequence visible inside a concurrent group", () => {
      const app = compose().link(link).step(producer).step([reader])

      expect(() => app.guard()).not.toThrow()
    })

    it("makes a concurrent group's outputs available to the next step", () => {
      const app = compose().link(link).step([producer]).step(reader)

      expect(() => app.guard()).not.toThrow()
    })

    it("names the link leading to an invalid context", () => {
      const invalid = wire({ source: build<number>(42), target: input })
      const app = compose().link(invalid).step(reader)

      const message =
        "Invalid context at Seq > #1 Task[reader] -> Spot[input]: expected a Spot, array, or record, got 42."
      expect(() => app.guard()).toThrow(message)
    })

    describe("an optional read", () => {
      const task = createTask({ meta: { name: "reader" }, run: { context: optional(input), fn: identity } })

      it("allows an absent producer", () => {
        const app = compose().link(link).step(task)

        expect(() => app.guard()).not.toThrow()
      })

      it("allows an earlier producer", () => {
        const app = compose().link(link).step(producer).step(task)

        expect(() => app.guard()).not.toThrow()
      })

      it("rejects a later producer even when another input is unwired", () => {
        const context = optional(shape({ input, value: producer.result }))
        const consumer = createTask({ meta: { name: "consumer" }, run: { context, fn: identity } })

        const app = compose().step(consumer).step(producer)

        expect(() => app.guard()).toThrow(UnsatisfiedDependencyError)
      })

      it("rejects a concurrent producer in a later branch", () => {
        const app = compose().link(link).step([task, producer])

        expect(() => app.guard()).toThrow(UnsatisfiedDependencyError)
      })

      it("rejects a concurrent producer in an earlier branch", () => {
        const app = compose().link(link).step([producer, task])

        expect(() => app.guard()).toThrow(UnsatisfiedDependencyError)
      })

      it("shows the path into a cycle", () => {
        const state = spot<number>("state")
        const cycle = wire({ source: [state, input], target: [input, state] })

        const app = compose().link(cycle).step(task)

        const message = "Spot[input] depends on itself at Seq > #1 Task[reader] -> Spot[input] -> Spot[state]."
        expect(() => app.guard()).toThrow(message)
      })
    })
  })

  describe("unused", () => {
    it("names the unused target of a partially used wire", () => {
      const other = spot<number>("other")
      const link = wire({ source: [literal(1), literal(2)], target: [input, other] })
      const app = compose().link(link).step(reader)

      expect(() => app.guard()).toThrow("Unused link to Spot[other].")
    })

    it("distinguishes two targets with the same name", () => {
      const other = spot<number>("input") as SpotKind.Link
      const link = wire({ source: [literal(1), literal(2)], target: [input, other] })
      const app = compose().link(link).step(reader)

      guard(app[Node$])

      expect(handler.warn).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ ref: other[Target$] }))
    })

    it("counts intermediate links as used", () => {
      const intermediate = spot<number>("intermediate")
      const source = wire({ source: literal(1), target: intermediate })
      const target = wire({ source: intermediate, target: input })

      const preset = compose().link(target).step(reader)
      const app = compose().link(source).step(preset)

      guard(app[Node$])

      expect(handler.warn).not.toHaveBeenCalled()
    })

    it("warns on an unreachable cycle", () => {
      const cycle = wire({ source: input, target: input })
      const app = compose().link(cycle)

      guard(app[Node$])

      expect(handler.warn).toHaveBeenCalledExactlyOnceWith(expect.any(UnusedLinkError))
    })

    describe("a cyclic context", () => {
      const loop = spot<number>("loop") as SpotKind.Link
      const cycle = wire({ source: loop, target: loop })
      const link = wire({ source: literal(1), target: input })

      const context = shape({ input, loop })
      const task = createTask({ meta: { name: "task" }, run: { context, fn: identity } })
      const preset = compose().link(link).link(cycle).step(task)

      it("warns on both links when the context cannot resolve", () => {
        guard(preset[Node$])

        expect(handler.warn).toHaveBeenCalledTimes(2)
      })

      it("counts the link followed by another reader", () => {
        const app = preset.step(reader)

        guard(app[Node$])

        expect(handler.warn).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ ref: loop[Target$] }))
      })
    })

    it("excludes ambiguous targets", () => {
      const link = wire({ source: literal(1), target: input })
      const app = compose().link(link).link(link)

      guard(app[Node$])

      expect(handler.warn).not.toHaveBeenCalled()
    })
  })
})
