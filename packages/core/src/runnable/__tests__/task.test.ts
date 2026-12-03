import { Missing$ } from "@computable"
import { createTask, Execute$, type RunnableInternal } from "@runnable"
import { describe, expect, it, vi } from "vitest"

describe("task", () => {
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

  describe("execute.context", () => {
    it("skips on missing context", async () => {
      const fn = vi.fn()

      const task = createTask({ meta: { name: "test" }, run: { fn } })
      const runnable = task as unknown as RunnableInternal<unknown>

      const result = await runnable[Execute$](Missing$)

      expect(fn).not.toHaveBeenCalled()
      expect(result).toStrictEqual({ status: "skip" })
    })
  })

  describe("execute.enabled", () => {
    it("skips on false result", async () => {
      const task = createTask({ meta: { name: "test" }, run: { fn: vi.fn() }, enabled: { fn: () => false } })
      const runnable = task as unknown as RunnableInternal<unknown>

      const result = await runnable[Execute$]({ run: undefined, enabled: undefined })

      expect(result).toStrictEqual({ status: "skip" })
    })

    it("fails on throw", async () => {
      const task = createTask({
        meta: { name: "test" },
        run: { fn: vi.fn() },
        enabled: { fn: () => Promise.reject("error") },
      })

      const runnable = task as unknown as RunnableInternal<unknown>

      const result = await runnable[Execute$]({ run: undefined, enabled: undefined })

      expect(result).toStrictEqual({ status: "fail", error: "error" })
    })
  })
})
