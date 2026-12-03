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
    it("rejects non-composable arguments", () => {
      const app = compose()
      const message = `${LIBRARY_NAME} Invalid argument passed to step.`

      expect(
        // @ts-expect-error
        () => app.step({ value: 123 }),
      ).toThrow(message)
    })
  })

  describe("guard", () => {
    it("throws on warning graph", () => {
      const alpha = tag<number>("alpha")
      const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha })

      const app = compose().step(wire)

      const message = `Unused Wire found with name Wire[alpha] for Tag[alpha] in step root > #1.`

      expect(() => app.guard()).toThrow(message)
    })

    it("throws on error graph", () => {
      const alpha = tag<number>("alpha")

      const app = compose()
        .step(createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha }))
        .step(createWire({ meta: { name: "alpha" }, source: literal(2), target: alpha }))

      const message = `A duplicate Wire found with name Wire[alpha] in step root > #2.`

      expect(() => app.guard()).toThrow(message)
    })
  })

  describe("graph", () => {
    it("provides correct graph structure", () => {
      const alpha = tag<number>("alpha")

      const task = createTask({ meta: { name: "task" }, run: { fn: () => {} } })
      const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha })

      const graph = compose().meta({ name: "app" }).step(wire).step(task).graph()

      const result = { type: "seq", meta: { name: "app" }, children: [{ type: "run" }, { type: "run" }] }
      expect(graph).toMatchObject(result)
    })
  })

  describe("run", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(identity)

    afterAll(() => warn.mockRestore())

    it("warns on guard warning", async () => {
      const alpha = tag<number>("alpha")
      const wire = createWire({ meta: { name: "alpha" }, source: literal(1), target: alpha })

      await compose().step(wire).run()

      const message = "Unused Wire found with name Wire[alpha] for Tag[alpha] in step root > #1."
      expect(warn).toHaveBeenCalledWith(LIBRARY_NAME, message)
    })
  })
})
