import { Missing$ } from "@computable"
import { createTask, Execute$, type Runnable, type RunnableInternal } from "@runnable"
import { describe, expect, it, vi } from "vitest"

const execute = (task: Runnable, context: unknown) => (task as RunnableInternal)[Execute$](context)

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
      const fn = vi.fn()
      const task = createTask({ meta: { name: "test" }, run: { fn } })

      const result = await execute(task, Missing$)

      expect(fn).not.toHaveBeenCalled()
      expect(result).toStrictEqual({ status: "skip" })
    })
  })

  describe("enabled", () => {
    const context = { run: undefined, enabled: undefined }

    it("skips when it returns false", async () => {
      const task = createTask({ meta: { name: "test" }, run: { fn: () => null }, enabled: { fn: () => false } })

      const result = await execute(task, context)

      expect(result).toStrictEqual({ status: "skip" })
    })

    it("fails when it throws", async () => {
      const error = new Error("test")
      const enabled = { fn: () => Promise.reject(error) }

      const task = createTask({ meta: { name: "test" }, run: { fn: () => null }, enabled })

      const result = await execute(task, context)

      expect(result).toStrictEqual({ status: "fail", error })
    })
  })
})
