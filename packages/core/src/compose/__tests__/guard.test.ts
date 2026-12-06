import { compose, Node$ } from "@compose"
import { literal, optional, reference } from "@computable"
import { createTask, createWire, tag } from "@runnable"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createGuard } from "../guard"

const handler = { error: vi.fn<(message: string) => void>(), warn: vi.fn<(message: string) => void>() }
const guard = createGuard({ handler })

beforeEach(() => (handler.error.mockClear(), handler.warn.mockClear()))

describe("duplicate guard", () => {
  const fn = vi.fn<() => void>()

  const task = createTask({ meta: { name: "beta" }, run: { fn } })
  const alpha = tag<number>("alpha")

  describe("calls error on duplicate wire", () => {
    it("in the same step (concurrent)", () => {
      const app = compose().step([
        createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }),
        createWire({ meta: { name: "alpha" }, source: literal(2), target: alpha }),
      ])

      guard(app[Node$])

      const message = "A duplicate Wire found with name Wire[alpha] in step root > #1 > #2."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("in different steps (sequential)", () => {
      const app = compose()
        .step(createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }))
        .step(createWire({ meta: { name: "alpha" }, source: literal(2), target: alpha }))

      guard(app[Node$])

      const message = "A duplicate Wire found with name Wire[alpha] in step root > #2."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })
  })

  describe("calls error on duplicate task", () => {
    it("in the same step (concurrent)", () => {
      const app = compose().step([task, task])

      guard(app[Node$])

      const message = "A duplicate Task found with name Task[beta] in step root > #1 > #2."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("in different steps (sequential)", () => {
      const app = compose().step(task).step(task)

      guard(app[Node$])

      const message = "A duplicate Task found with name Task[beta] in step root > #2."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })
  })

  it("provides rich path", () => {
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

  it("passes with no duplicates", () => {
    const fn = vi.fn<(n: number) => void>()

    const alpha = tag<number>("alpha")
    const task = createTask({ meta: { name: "beta" }, run: { fn, context: alpha.value } })

    const app = compose()
      .step(createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }))
      .step(task)

    guard(app[Node$])

    expect(handler.error).not.toHaveBeenCalled()
  })
})

describe("unsatisfied guard", () => {
  const fn = vi.fn<(n: number) => void>()

  it("calls error on task missing wire context", () => {
    const provider = tag<number>("alpha")
    const consumer = createTask({ meta: { name: "beta" }, run: { fn, context: provider.value } })

    const app = compose().step(consumer)

    guard(app[Node$])

    const message =
      "Unsatisfied dependencies found for Task with name Task[beta] in step root > #1: missing Tag[alpha]."
    expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
  })

  it("calls error on task missing task context", () => {
    const provider = createTask({ meta: { name: "alpha" }, run: { fn: () => 0 } })
    const consumer = createTask({ meta: { name: "beta" }, run: { fn, context: provider.result } })

    const app = compose().step(consumer)

    guard(app[Node$])

    const message =
      "Unsatisfied dependencies found for Task with name Task[beta] in step root > #1: missing Task[alpha]::result."
    expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
  })

  it("calls error on wire missing wire context", () => {
    const alpha = tag<number>("alpha")
    const beta = tag<number>("beta")

    const app = compose().step(createWire({ meta: { name: "beta" }, source: alpha.value, target: beta }))

    guard(app[Node$])

    const message =
      "Unsatisfied dependencies found for Wire with name Wire[beta] in step root > #1: missing Tag[alpha]."
    expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
  })

  it("calls error on wire missing task context", () => {
    const provider = createTask({ meta: { name: "alpha" }, run: { fn: () => 0 } })
    const intermediate = tag<string>("beta")

    const app = compose().step(createWire({ meta: { name: "beta" }, source: provider.status, target: intermediate }))

    guard(app[Node$])

    const message =
      "Unsatisfied dependencies found for Wire with name Wire[beta] in step root > #1: missing Task[alpha]::status."
    expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
  })

  it("calls error on task missing context in its local con thread", () => {
    const provider = tag<number>("alpha")

    const taskA = createTask({ meta: { name: "A" }, run: { fn: vi.fn(), context: provider.value } })
    const taskB = createTask({ meta: { name: "B" }, run: { fn: vi.fn(), context: provider.value } })

    const app = compose().step([
      compose()
        .step(createWire({ meta: { name: "alpha" }, source: literal(1), target: provider }))
        .step(taskA),
      compose().step(taskB),
    ])

    guard(app[Node$])

    const message =
      "Unsatisfied dependencies found for Task with name Task[B] in step root > #1 > #2 > #1: missing Tag[alpha]."
    expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
  })

  it("rejects dependencies between concurrent unit members", () => {
    const provider = tag<number>("alpha")
    const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: provider })
    const task = createTask({ meta: { name: "beta" }, run: { fn, context: provider.value } })

    const app = compose.concurrent().branch(wire).branch(task)

    guard(app[Node$])

    const message =
      "Unsatisfied dependencies found for Task with name Task[beta] in step root > #2: missing Tag[alpha]."

    expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
  })

  it("passes earlier writes into a concurrent group", () => {
    const alpha = tag<number>("alpha")
    const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha })
    const reader = createTask({ meta: { name: "reader" }, run: { context: alpha.value, fn } })

    const app = compose().step(wire).step([reader])

    guard(app[Node$])

    expect(handler.error).not.toHaveBeenCalled()
  })

  describe("missing list", () => {
    const alpha = tag<number>("alpha")
    const beta = tag<number>("beta")

    const task = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context: [alpha.value, beta.value] } })

    it("calls error with a full missing list", () => {
      const app = compose().step(task)

      guard(app[Node$])

      const message =
        "Unsatisfied dependencies found for Task with name Task[beta] in step root > #1: missing Tag[alpha], Tag[beta]."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("only reports missing dependencies for the task", () => {
      const app = compose()
        .step(createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }))
        .step(task)

      guard(app[Node$])

      const message =
        "Unsatisfied dependencies found for Task with name Task[beta] in step root > #2: missing Tag[beta]."
      expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
    })
  })

  it("provides rich path", () => {
    const provider = tag<number>("alpha")
    const consumer = createTask({ meta: { name: "beta" }, run: { fn, context: provider.value } })

    const app = compose()
      .meta({ name: "MyApp" })
      .step(compose().meta({ name: "Layout" }).step(consumer))

    guard(app[Node$])

    const message =
      "Unsatisfied dependencies found for Task with name Task[beta] in step MyApp > #1 (Layout) > #1: missing Tag[alpha]."
    expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
  })

  describe("passes when satisfied", () => {
    it("plain wire to task", () => {
      const provider = tag<number>("alpha")

      const consumer = createTask({ meta: { name: "beta" }, run: { fn, context: provider.value } })
      const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: provider })

      const app = compose().step(wire).step(consumer)

      guard(app[Node$])

      expect(handler.error).not.toHaveBeenCalled()
      expect(handler.warn).not.toHaveBeenCalled()
    })

    it("multiwire to task", () => {
      const a = tag<number>("a")
      const b = tag<string>("b")

      const context = { a: a.value, b: b.value }

      const consumer = createTask({ meta: { name: "gamma" }, run: { fn: vi.fn(), context } })
      const wire = createWire({ meta: { name: "omega" }, source: literal({ a: 1, b: "x" }), target: { a, b } })

      const app = compose().step(wire).step(consumer)

      guard(app[Node$])

      expect(handler.error).not.toHaveBeenCalled()
      expect(handler.warn).not.toHaveBeenCalled()
    })
  })

  it("handles unknown dependency", () => {
    const symbol = Symbol()
    const spot = reference<number>(symbol)

    const consumer = createTask({ meta: { name: "beta" }, run: { fn, context: spot } })
    const node = compose().step(consumer)

    guard(node[Node$])

    const message = "Unsatisfied dependencies found for Task with name Task[beta] in step root > #1: missing <unknown>."
    expect(handler.error).toHaveBeenCalledExactlyOnceWith(message)
  })
})

describe("unused guard", () => {
  const alpha = tag<number>("alpha")

  describe("optional reads", () => {
    const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha })
    const reader = createTask({
      meta: { name: "reader" },
      run: { context: optional(alpha.value), fn: () => {} },
    })

    it("warns when the only reader is a concurrent sibling, in either order", () => {
      guard(compose.concurrent().branch(wire).branch(reader)[Node$])
      guard(compose.concurrent().branch(reader).branch(wire)[Node$])

      const error = "Unused Wire found with name Wire[alpha] for Tag[alpha] in step root"

      expect(handler.warn).toHaveBeenNthCalledWith(1, `${error} > #1.`)
      expect(handler.warn).toHaveBeenNthCalledWith(2, `${error} > #2.`)
    })

    it("counts a reader after the concurrent group", () => {
      guard(compose().step([wire]).step(reader)[Node$])

      expect(handler.warn).not.toHaveBeenCalled()
    })

    it("allows an optional read before the writer", () => {
      guard(compose().step(reader).step(wire)[Node$])

      const error = "Unused Wire found with name Wire[alpha] for Tag[alpha] in step root > #2."

      expect(handler.error).not.toHaveBeenCalled()
      expect(handler.warn).toHaveBeenCalledExactlyOnceWith(error)
    })
  })

  it("warns on unused wire (seq)", () => {
    const node = compose().step(createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }))

    guard(node[Node$])

    const message = "Unused Wire found with name Wire[alpha] for Tag[alpha] in step root > #1."
    expect(handler.warn).toHaveBeenCalledWith(message)
  })

  it("warns on unused wire (con)", () => {
    const beta = tag<number>("alpha")
    const task = createTask({ meta: { name: "test" }, run: { fn: vi.fn(), context: beta.value } })

    const node = compose()
      .step([
        createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }),
        createWire({ meta: { name: "alpha" }, source: literal(2), target: beta }),
      ])
      .step(task)

    guard(node[Node$])

    const message = "Unused Wire found with name Wire[alpha] for Tag[alpha] in step root > #1 > #1."
    expect(handler.warn).toHaveBeenCalledWith(message)
  })

  it("warns on partially unused multiwire", () => {
    const a = tag<number>("a")
    const b = tag<string>("b")

    const consumer = createTask({ meta: { name: "gamma" }, run: { fn: vi.fn(), context: a.value } })
    const wire = createWire({ meta: { name: "omega" }, source: literal({ a: 1, b: "x" }), target: { a, b } })

    const app = compose().step(wire).step(consumer)

    guard(app[Node$])

    expect(handler.warn).toHaveBeenCalledWith("Unused Wire found with name Wire[omega] for Tag[b] in step root > #1.")
  })

  it("provides rich path", () => {
    const node = compose()
      .meta({ name: "MyApp" })
      .step(
        compose()
          .meta({ name: "Layout" })
          .step(createWire({ meta: { name: "alpha" }, source: literal(2), target: alpha })),
      )

    guard(node[Node$])

    const message = "Unused Wire found with name Wire[alpha] for Tag[alpha] in step MyApp > #1 (Layout) > #1."
    expect(handler.warn).toHaveBeenCalledWith(message)
  })
})
