import { compose, Node$ } from "@compose"
import { reference } from "@computable"
import { createTask } from "@runnable"
import { describe, expect, it, vi } from "vitest"
import { run } from "../../compose/runner"

describe("createTask", () => {
  describe("meta", () => {
    it("preserves the supplied reference", () => {
      const meta = { name: "test" }

      const task = createTask({ meta, run: { fn: () => null } })

      expect(task.meta).toBe(meta)
    })

    it("freezes the supplied metadata", () => {
      const task = createTask({ meta: { name: "test" }, run: { fn: () => null } })

      const frozen = Object.isFrozen(task.meta)

      expect(frozen).toBe(true)
    })
  })

  describe("run", () => {
    it("skips when its context is missing", async () => {
      const fn = vi.fn<(value: number) => void>()
      const task = createTask({ meta: { name: "test" }, run: { context: reference<number>(Symbol()), fn } })

      const app = compose().step(task)
      const scope = await run(app[Node$])

      expect(fn).not.toHaveBeenCalled()
      expect(scope.get(task.status)).toBe("skip")
    })
  })

  describe("enabled", () => {
    it("skips when it returns false", async () => {
      const task = createTask({ meta: { name: "test" }, run: { fn: () => null }, enabled: { fn: () => false } })

      const app = compose().step(task)
      const scope = await run(app[Node$])

      expect(scope.get(task.status)).toBe("skip")
    })

    it("fails when it throws", async () => {
      const error = new Error("test")
      const enabled = { fn: () => Promise.reject(error) }

      const task = createTask({ meta: { name: "test" }, run: { fn: () => null }, enabled })

      const app = compose().step(task)
      const scope = await run(app[Node$])

      expect(scope.get(task.status)).toBe("fail")
      expect(scope.get(task.error)).toBe(error)
    })
  })
})
