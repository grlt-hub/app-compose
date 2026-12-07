import { compose, Node$ } from "@compose"
import { literal, optional, reference } from "@computable"
import { createTask, createWire, tag } from "@runnable"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createGuard } from "../guard"

const handler = { error: vi.fn<(message: string) => void>(), warn: vi.fn<(message: string) => void>() }
const guard = createGuard({ handler })

beforeEach(() => (handler.error.mockClear(), handler.warn.mockClear()))

describe("guard", () => {
  const alpha = tag<number>("alpha")
  const fn = vi.fn<(value: number) => void>()

  describe("duplicate", () => {
    const task = createTask({ meta: { name: "beta" }, run: { fn: () => null } })

    it("reports a wire repeated in a concurrent group", () => {
      const app = compose().step([
        createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }),
        createWire({ meta: { name: "alpha" }, source: literal(2), target: alpha }),
      ])

      guard(app[Node$])

      const message = "A duplicate Wire found with name Wire[alpha] in step root > #1 > #2."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("reports a wire repeated in sequence", () => {
      const app = compose()
        .step(createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }))
        .step(createWire({ meta: { name: "alpha" }, source: literal(2), target: alpha }))

      guard(app[Node$])

      const message = "A duplicate Wire found with name Wire[alpha] in step root > #2."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("reports a task repeated in a concurrent group", () => {
      const app = compose().step([task, task])

      guard(app[Node$])

      const message = "A duplicate Task found with name Task[beta] in step root > #1 > #2."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("reports a task repeated in sequence", () => {
      const app = compose().step(task).step(task)

      guard(app[Node$])

      const message = "A duplicate Task found with name Task[beta] in step root > #2."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("names the path through named composers", () => {
      const app = compose()
        .meta({ name: "MyApp" })
        .step(createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }))
        .step([
          compose()
            .meta({ name: "Layout" })
            .step(createWire({ meta: { name: "alpha" }, source: literal(2), target: alpha })),
        ])

      guard(app[Node$])

      const message = "A duplicate Wire found with name Wire[alpha] in step MyApp > #2 > #1 (Layout) > #1."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("passes without duplicates", () => {
      const reader = createTask({ meta: { name: "beta" }, run: { fn, context: alpha.value } })

      const app = compose()
        .step(createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }))
        .step(reader)

      guard(app[Node$])

      expect(handler.error).not.toHaveBeenCalled()
    })
  })

  describe("unsatisfied", () => {
    const reader = createTask({ meta: { name: "beta" }, run: { fn, context: alpha.value } })

    it("reports a task reading an unwired tag", () => {
      const app = compose().step(reader)

      guard(app[Node$])

      const message =
        "Unsatisfied dependencies found for Task with name Task[beta] in step root > #1: missing Tag[alpha]."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("reports a task reading a task outside the app", () => {
      const provider = createTask({ meta: { name: "alpha" }, run: { fn: () => 0 } })
      const consumer = createTask({ meta: { name: "beta" }, run: { fn, context: provider.result } })

      const app = compose().step(consumer)

      guard(app[Node$])

      const message =
        "Unsatisfied dependencies found for Task with name Task[beta] in step root > #1: missing Task[alpha]::result."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("reports a wire reading an unwired tag", () => {
      const beta = tag<number>("beta")

      const app = compose().step(createWire({ meta: { name: "beta" }, source: alpha.value, target: beta }))

      guard(app[Node$])

      const message =
        "Unsatisfied dependencies found for Wire with name Wire[beta] in step root > #1: missing Tag[alpha]."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("reports a wire reading a task outside the app", () => {
      const provider = createTask({ meta: { name: "alpha" }, run: { fn: () => 0 } })
      const beta = tag<string>("beta")

      const app = compose().step(createWire({ meta: { name: "beta" }, source: provider.status, target: beta }))

      guard(app[Node$])

      const message =
        "Unsatisfied dependencies found for Wire with name Wire[beta] in step root > #1: missing Task[alpha]::status."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("reports a read from a sibling of an array step", () => {
      const a = createTask({ meta: { name: "A" }, run: { fn, context: alpha.value } })
      const b = createTask({ meta: { name: "B" }, run: { fn, context: alpha.value } })

      const app = compose().step([
        compose()
          .step(createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }))
          .step(a),
        compose().step(b),
      ])

      guard(app[Node$])

      const message =
        "Unsatisfied dependencies found for Task with name Task[B] in step root > #1 > #2 > #1: missing Tag[alpha]."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("reports a read from a sibling of a concurrent unit", () => {
      const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha })

      const app = compose.concurrent().branch(wire).branch(reader)

      guard(app[Node$])

      const message =
        "Unsatisfied dependencies found for Task with name Task[beta] in step root > #2: missing Tag[alpha]."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("lists every missing dependency", () => {
      const beta = tag<number>("beta")
      const task = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: [alpha.value, beta.value] } })

      const app = compose().step(task)

      guard(app[Node$])

      const message =
        "Unsatisfied dependencies found for Task with name Task[beta] in step root > #1: missing Tag[alpha], Tag[beta]."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("lists only the missing dependencies", () => {
      const beta = tag<number>("beta")
      const task = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: [alpha.value, beta.value] } })

      const app = compose()
        .step(createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }))
        .step(task)

      guard(app[Node$])

      const message =
        "Unsatisfied dependencies found for Task with name Task[beta] in step root > #2: missing Tag[beta]."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("names a dependency without a description <unknown>", () => {
      const consumer = createTask({ meta: { name: "beta" }, run: { fn, context: reference<number>(Symbol()) } })

      const app = compose().step(consumer)

      guard(app[Node$])

      const message =
        "Unsatisfied dependencies found for Task with name Task[beta] in step root > #1: missing <unknown>."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("names the path through named composers", () => {
      const app = compose()
        .meta({ name: "MyApp" })
        .step(compose().meta({ name: "Layout" }).step(reader))

      guard(app[Node$])

      const message =
        "Unsatisfied dependencies found for Task with name Task[beta] in step MyApp > #1 (Layout) > #1: missing Tag[alpha]."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("passes a task reading a wired tag", () => {
      const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha })

      const app = compose().step(wire).step(reader)

      guard(app[Node$])

      expect(handler.error).not.toHaveBeenCalled()
    })

    it("passes a task reading a multi-tag wire", () => {
      const a = tag<number>("a")
      const b = tag<string>("b")

      const consumer = createTask({
        meta: { name: "gamma" },
        run: {
          context: { a: a.value, b: b.value },
          fn: vi.fn(),
        },
      })

      const wire = createWire({ meta: { name: "omega" }, source: literal({ a: 1, b: "x" }), target: { a, b } })

      const app = compose().step(wire).step(consumer)

      guard(app[Node$])

      expect(handler.error).not.toHaveBeenCalled()
    })

    it("passes a read of a write before a concurrent group", () => {
      const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha })

      const app = compose().step(wire).step([reader])

      guard(app[Node$])

      expect(handler.error).not.toHaveBeenCalled()
    })

    it("passes an optional read before its writer", () => {
      const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha })
      const early = createTask({ meta: { name: "early" }, run: { context: optional(alpha.value), fn: () => null } })

      const app = compose().step(early).step(wire)

      guard(app[Node$])

      expect(handler.error).not.toHaveBeenCalled()
    })
  })

  describe("unused", () => {
    const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha })
    const reader = createTask({ meta: { name: "reader" }, run: { context: optional(alpha.value), fn: () => null } })

    it("warns on a wire nobody reads", () => {
      const app = compose().step(wire)

      guard(app[Node$])

      const message = "Unused Wire found with name Wire[alpha] for Tag[alpha] in step root > #1."
      expect(handler.warn).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("warns on an unread wire in a concurrent group", () => {
      const beta = tag<number>("beta")
      const task = createTask({ meta: { name: "test" }, run: { fn, context: beta.value } })

      const app = compose()
        .step([wire, createWire({ meta: { name: "beta" }, source: literal(2), target: beta })])
        .step(task)

      guard(app[Node$])

      const message = "Unused Wire found with name Wire[alpha] for Tag[alpha] in step root > #1 > #1."
      expect(handler.warn).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("warns on the unread tag of a multi-tag wire", () => {
      const a = tag<number>("a")
      const b = tag<string>("b")

      const consumer = createTask({ meta: { name: "gamma" }, run: { fn, context: a.value } })
      const wire = createWire({ meta: { name: "omega" }, source: literal({ a: 1, b: "x" }), target: { a, b } })

      const app = compose().step(wire).step(consumer)

      guard(app[Node$])

      const message = "Unused Wire found with name Wire[omega] for Tag[b] in step root > #1."
      expect(handler.warn).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("warns when the only reader is a later concurrent sibling", () => {
      const app = compose.concurrent().branch(wire).branch(reader)

      guard(app[Node$])

      const message = "Unused Wire found with name Wire[alpha] for Tag[alpha] in step root > #1."
      expect(handler.warn).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("warns when the only reader is an earlier concurrent sibling", () => {
      const app = compose.concurrent().branch(reader).branch(wire)

      guard(app[Node$])

      const message = "Unused Wire found with name Wire[alpha] for Tag[alpha] in step root > #2."
      expect(handler.warn).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("warns when the only reader comes before the wire", () => {
      const app = compose().step(reader).step(wire)

      guard(app[Node$])

      const message = "Unused Wire found with name Wire[alpha] for Tag[alpha] in step root > #2."
      expect(handler.warn).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("names the path through named composers", () => {
      const app = compose()
        .meta({ name: "MyApp" })
        .step(compose().meta({ name: "Layout" }).step(wire))

      guard(app[Node$])

      const message = "Unused Wire found with name Wire[alpha] for Tag[alpha] in step MyApp > #1 (Layout) > #1."
      expect(handler.warn).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("passes a wire that a later step reads", () => {
      const app = compose().step(wire).step(reader)

      guard(app[Node$])

      expect(handler.warn).not.toHaveBeenCalled()
    })

    it("passes a reader after the concurrent group", () => {
      const app = compose().step([wire]).step(reader)

      guard(app[Node$])

      expect(handler.warn).not.toHaveBeenCalled()
    })
  })
})
