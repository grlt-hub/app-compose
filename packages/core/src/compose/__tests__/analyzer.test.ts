import { Node$, compose } from "@compose"
import { Pointer$, type SpotKind, Target$, literal, reference, shape, spot, wire } from "@computable"
import { createTask } from "@runnable"
import { identity } from "@shared"
import { describe, expect, it, vi } from "vitest"
import { createAnalyzer } from "../analyzer"

describe("analyze", () => {
  it("provides the task's result, status, and error", () => {
    const task = createTask({ meta: { name: "task" }, run: { fn: () => 42 } })
    const output = [task.result, task.status, task.error] as SpotKind.Reference[]

    const app = compose().step(task)
    const { analyze } = createAnalyzer(app[Node$])

    const { provides } = analyze(task)

    const expected = new Set(output.map((ref) => ref[Pointer$]))
    expect(new Set(provides)).toStrictEqual(expected)
  })

  it("traverses a shared shape once across runnables", () => {
    const read = vi.fn(() => value)
    const value = reference<number>(Symbol())

    const source = Object.defineProperty({}, "value", { enumerable: true, get: read })
    const context = shape(source)

    const a = createTask({ meta: { name: "a" }, run: { context, fn: identity } })
    const b = createTask({ meta: { name: "b" }, run: { context, fn: identity } })

    const app = compose().step([a, b])
    const { analyze } = createAnalyzer(app[Node$])

    analyze(a)
    analyze(b)

    expect(read).toHaveBeenCalledTimes(1)
  })

  describe("a link", () => {
    const input = spot<number>("input") as SpotKind.Link
    const reader = createTask({ meta: { name: "reader" }, run: { context: input, fn: identity } })
    const link = wire({ source: literal(1), target: input })

    it("follows links across nested compositions", () => {
      const id = Symbol()
      const intermediate = spot<number>("intermediate")

      const outer = wire({ source: reference<number>(id), target: intermediate })
      const inner = wire({ source: intermediate, target: input })

      const preset = compose.concurrent().branch(reader).link(inner)
      const app = compose().step(preset).link(outer)

      const { analyze } = createAnalyzer(app[Node$])
      const { requires } = analyze(reader)

      expect(requires).toHaveProperty("required", new Set([id]))
    })

    it("resolves the same runnable separately for each root", () => {
      const preset = compose().step(reader)
      const app = preset.link(link)

      const wired = createAnalyzer(app[Node$])
      const standalone = createAnalyzer(preset[Node$])

      const bound = wired.analyze(reader)
      const unbound = standalone.analyze(reader)

      expect(bound.requires).toHaveProperty("required", new Set())
      expect(unbound.requires).toHaveProperty("required", new Set([input[Target$]]))
    })

    it("reports an ambiguous source across nested compositions", () => {
      const preset = compose().step(reader).link(link)
      const app = compose().step(preset).link(link)

      const { analyze } = createAnalyzer(app[Node$])
      const { requires } = analyze(reader)

      const ref = input[Target$]
      expect(requires).toStrictEqual({ type: "ambiguous-source", ref, path: [ref] })
    })

    it("records only the target used by the runnable", () => {
      const other = spot<number>("other")
      const pair = wire({ source: [literal(1), literal(2)], target: [input, other] })

      const app = compose().step(reader).link(pair)

      const { analyze } = createAnalyzer(app[Node$])

      const { requires } = analyze(reader)

      expect(requires).toHaveProperty("refchain", new Set([input[Target$]]))
    })
  })
})
