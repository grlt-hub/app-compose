import { compose, Node$ } from "@compose"
import { literal } from "@computable"
import { createTask, createWire, tag } from "@runnable"
import { identity, LIBRARY_NAME } from "@shared"
import { afterAll, describe, expect, it, vi } from "vitest"

describe("compose", () => {
  describe("meta", () => {
    it("freezes the merged metadata", () => {
      const app = compose().meta({ name: "app" }).meta({ name: "renamed" })

      const frozen = Object.isFrozen(app[Node$].meta)

      expect(frozen).toBe(true)
    })
  })

  describe("step", () => {
    it("throws on a non-composable argument", () => {
      const app = compose()
      const message = `${LIBRARY_NAME} Invalid argument passed to step.`

      // @ts-expect-error - exercise runtime validation on a non-composable argument
      const step = () => app.step({ value: 123 })

      expect(step).toThrow(message)
    })
  })

  describe("branch", () => {
    it("throws on a non-composable argument", () => {
      const app = compose.concurrent()
      const message = `${LIBRARY_NAME} Invalid argument passed to branch.`

      // @ts-expect-error - exercise runtime validation on a non-composable argument
      const branch = () => app.branch({ value: 123 })

      expect(branch).toThrow(message)
    })
  })

  describe("guard", () => {
    it("throws on a warning", () => {
      const alpha = tag<number>("alpha")
      const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha })

      const app = compose().step(wire)

      const message = `Unused Wire found with name Wire[alpha] for Tag[alpha] in step root > #1.`

      expect(() => app.guard()).toThrow(message)
    })

    it("throws on an error", () => {
      const alpha = tag<number>("alpha")

      const app = compose()
        .step(createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }))
        .step(createWire({ meta: { name: "alpha" }, source: literal(2), target: alpha }))

      const message = `A duplicate Wire found with name Wire[alpha] in step root > #2.`

      expect(() => app.guard()).toThrow(message)
    })
  })

  describe("graph", () => {
    it("returns the composition tree", () => {
      const alpha = tag<number>("alpha")

      const task = createTask({ meta: { name: "task" }, run: { fn: () => {} } })
      const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha })

      const graph = compose().meta({ name: "app" }).step(wire).step(task).graph()

      const expected = { type: "seq", meta: { name: "app" }, children: [{ type: "run" }, { type: "run" }] }
      expect(graph).toMatchObject(expected)
    })
  })

  describe("run", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(identity)

    afterAll(() => warn.mockRestore())

    it("logs a guard warning", async () => {
      const alpha = tag<number>("alpha")
      const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha })

      await compose().step(wire).run()

      const message = "Unused Wire found with name Wire[alpha] for Tag[alpha] in step root > #1."
      expect(warn).toHaveBeenCalledWith(LIBRARY_NAME, message)
    })

    it("throws on a guard error", async () => {
      const alpha = tag<number>("alpha")

      const app = compose()
        .step(createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }))
        .step(createWire({ meta: { name: "alpha" }, source: literal(2), target: alpha }))

      const message = "A duplicate Wire found with name Wire[alpha] in step root > #2."
      await expect(app.run()).rejects.toThrow(message)
    })
  })
})
