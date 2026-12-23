import { compose, Node$ } from "@compose"
import { literal, spot, wire } from "@computable"
import { AmbiguousSourceError, UnusedLinkError } from "@error"
import { createTask } from "@runnable"
import { identity, LIBRARY_NAME } from "@shared"
import { afterAll, describe, expect, it, vi } from "vitest"

describe("compose", () => {
  const input = spot<number>("input")
  const link = wire({ source: literal(1), target: input })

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

      // @ts-expect-error - exercise runtime validation on a non-composable argument
      const step = () => app.step({ value: 123 })

      expect(step).toThrow("Invalid argument passed to step.")
    })
  })

  describe("branch", () => {
    it("throws on a non-composable argument", () => {
      const app = compose.concurrent()

      // @ts-expect-error - exercise runtime validation on a non-composable argument
      const branch = () => app.branch({ value: 123 })

      expect(branch).toThrow("Invalid argument passed to branch.")
    })
  })

  describe("guard", () => {
    it("throws on a warning", () => {
      const app = compose().link(link)

      expect(() => app.guard()).toThrow(UnusedLinkError)
    })

    it("throws on an error", () => {
      const app = compose().link(link).link(link)

      expect(() => app.guard()).toThrow(AmbiguousSourceError)
    })
  })

  describe("graph", () => {
    it("returns the composition tree", () => {
      const task = createTask({ meta: { name: "task" }, run: { fn: () => {} } })

      const graph = compose().meta({ name: "app" }).step(task).link(link).graph()

      const expected = { type: "seq", meta: { name: "app" }, children: [{ type: "run" }] }
      expect(graph).toMatchObject(expected)
    })
  })

  describe("run", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(identity)

    afterAll(() => warn.mockRestore())

    it("logs a guard warning", async () => {
      await compose().link(link).run()

      const message = `${LIBRARY_NAME} Unused link to Spot[input].`
      expect(warn).toHaveBeenCalledExactlyOnceWith(message)
    })

    it("throws on a guard error", async () => {
      const scope = compose().link(link).link(link).run()

      await expect(scope).rejects.toThrow(AmbiguousSourceError)
    })
  })
})
