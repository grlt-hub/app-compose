import { compose, Node$, type Composer } from "@compose"
import { literal, optional, shape, spot, wire } from "@computable"
import { ReadonlySpotError } from "@error"
import { createTask, type TaskStatus } from "@runnable"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createAnalyzer } from "../analyzer"
import { run } from "../runner"

const execute = ({ [Node$]: node }: Composer) => run(node, createAnalyzer(node))

const alpha = createTask({ meta: { name: "alpha" }, run: { fn: () => ({ api: "alpha_api" }) } })

describe("run", () => {
  describe("run.context", () => {
    it("is undefined without a context", async () => {
      const fn = vi.fn()
      const beta = createTask({ meta: { name: "beta" }, run: { fn } })

      const app = compose().step(beta)
      await execute(app)

      expect(fn).toHaveBeenCalledWith(undefined)
    })

    it("receives a task result", async () => {
      const fn = vi.fn<(api: string) => void>()
      const beta = createTask({ meta: { name: "beta" }, run: { fn, context: alpha.result.api } })

      const app = compose().step(alpha).step(beta)
      await execute(app)

      expect(fn).toHaveBeenCalledWith("alpha_api")
    })

    it("receives a task status", async () => {
      const fn = vi.fn<(status: TaskStatus) => void>()
      const beta = createTask({ meta: { name: "beta" }, run: { fn, context: alpha.status } })

      const app = compose().step(alpha).step(beta)
      await execute(app)

      expect(fn).toHaveBeenCalledWith("done")
    })

    it("receives the status and error of a failed task", async () => {
      const error = new Error("test")
      const fn = vi.fn<(outcome: { status: TaskStatus; error: unknown }) => void>()

      const gamma = createTask({ meta: { name: "gamma" }, run: { fn: () => Promise.reject(error) } })
      const beta = createTask({
        meta: { name: "beta" },
        run: {
          context: { status: gamma.status, error: gamma.error },
          fn,
        },
      })

      const app = compose().step(gamma).step(beta)
      await execute(app)

      expect(fn).toHaveBeenCalledWith({ status: "fail", error })
    })

    it("receives a literal", async () => {
      const fn = vi.fn<(value: string) => void>()
      const beta = createTask({ meta: { name: "beta" }, run: { fn, context: literal("str") } })

      const app = compose().step(beta)
      await execute(app)

      expect(fn).toHaveBeenCalledWith("str")
    })

    it("receives undefined for a missing optional read", async () => {
      const fn = vi.fn<(api?: string) => void>()
      const beta = createTask({ meta: { name: "beta" }, run: { fn, context: optional(alpha.result.api) } })

      const app = compose().step(beta)
      await execute(app)

      expect(fn).toHaveBeenCalledWith(undefined)
    })
  })

  describe("enabled.context", () => {
    const fn = () => null

    it("is undefined without a context", async () => {
      const enabled = vi.fn(() => true)
      const beta = createTask({ meta: { name: "beta" }, run: { fn }, enabled: { fn: enabled } })

      const app = compose().step(beta)
      await execute(app)

      expect(enabled).toHaveBeenCalledWith(undefined)
    })

    it("receives a task result", async () => {
      const enabled = vi.fn((_: string) => true)
      const beta = createTask({
        meta: { name: "beta" },
        run: { fn },
        enabled: { fn: enabled, context: alpha.result.api },
      })

      const app = compose().step(alpha).step(beta)
      await execute(app)

      expect(enabled).toHaveBeenCalledWith("alpha_api")
    })

    it("receives a task status", async () => {
      const enabled = vi.fn((_: TaskStatus) => true)
      const beta = createTask({ meta: { name: "beta" }, run: { fn }, enabled: { fn: enabled, context: alpha.status } })

      const app = compose().step(alpha).step(beta)
      await execute(app)

      expect(enabled).toHaveBeenCalledWith("done")
    })

    it("receives no error from a task that is done", async () => {
      const enabled = vi.fn((_: { status: TaskStatus; error: unknown }) => true)
      const beta = createTask({
        meta: { name: "beta" },
        run: { fn },
        enabled: { fn: enabled, context: { status: alpha.status, error: optional(alpha.error) } },
      })

      const app = compose().step(alpha).step(beta)
      await execute(app)

      expect(enabled).toHaveBeenCalledWith({ status: "done", error: undefined })
    })

    it("receives a literal", async () => {
      const enabled = vi.fn((_: string) => true)
      const beta = createTask({
        meta: { name: "beta" },
        run: { fn },
        enabled: { fn: enabled, context: literal("str") },
      })

      const app = compose().step(beta)
      await execute(app)

      expect(enabled).toHaveBeenCalledWith("str")
    })

    it("receives undefined for a missing optional read", async () => {
      const enabled = vi.fn((_?: string) => true)
      const beta = createTask({
        meta: { name: "beta" },
        run: { fn },
        enabled: { fn: enabled, context: optional(alpha.result.api) },
      })

      const app = compose().step(beta)
      await execute(app)

      expect(enabled).toHaveBeenCalledWith(undefined)
    })

    it("resolves apart from run.context", async () => {
      const fn = vi.fn<(value: number) => void>()
      const enabled = vi.fn((_: string) => true)

      const beta = createTask({
        meta: { name: "beta" },
        run: { fn, context: literal(7) },
        enabled: { fn: enabled, context: literal("str") },
      })

      const app = compose().step(beta)
      await execute(app)

      expect(fn).toHaveBeenCalledWith(7)
      expect(enabled).toHaveBeenCalledWith("str")
    })

    it("shares a Spot with run.context", async () => {
      const fn = vi.fn<(api: string) => void>()
      const enabled = vi.fn((_: string) => true)

      const beta = createTask({
        meta: { name: "beta" },
        run: { fn, context: alpha.result.api },
        enabled: { fn: enabled, context: alpha.result.api },
      })

      const app = compose().step(alpha).step(beta)
      await execute(app)

      expect(fn).toHaveBeenCalledWith("alpha_api")
      expect(enabled).toHaveBeenCalledWith("alpha_api")
    })
  })

  describe("scope", () => {
    it("reads a task's result", async () => {
      const app = compose().step(alpha)
      const scope = await execute(app)

      expect(scope.get(alpha.result)).toStrictEqual({ api: "alpha_api" })
    })

    it("reads a task's status", async () => {
      const app = compose().step(alpha)
      const scope = await execute(app)

      expect(scope.get(alpha.status)).toBe("done")
    })

    it("reads a linked Spot", async () => {
      const test = spot<string>("test")
      const reader = createTask({ meta: { name: "reader" }, run: { fn: vi.fn(), context: test } })

      const link = wire({ source: literal("value"), target: test })
      const app = compose().step(reader).link(link)

      const scope = await execute(app)

      expect(scope.get(test)).toBe("value")
    })

    it("reads the results of concurrent tasks", async () => {
      const a = createTask({ meta: { name: "a" }, run: { fn: () => "a" } })
      const b = createTask({ meta: { name: "b" }, run: { fn: () => "b" } })

      const app = compose().step([a, b])
      const scope = await execute(app)

      expect(scope.get(a.result)).toBe("a")
      expect(scope.get(b.result)).toBe("b")
    })
  })

  it("rejects when a shape modifies a Spot", async () => {
    const input = spot<{ a: number }>("input")

    // @ts-expect-error - fields are readonly, so this exercises the runtime guard
    const context = shape(alpha.result, () => (input.a = literal(1)))
    const beta = createTask({ meta: { name: "beta" }, run: { fn: vi.fn(), context } })

    const app = compose().step(alpha).step(beta)
    const scope = execute(app)

    await expect(scope).rejects.toThrow(ReadonlySpotError)
  })

  describe("order", () => {
    let lock: Promise<void>
    let finished: "before-await" | "after-await" = "before-await"

    const a = createTask({ meta: { name: "a" }, run: { fn: () => lock.then(() => (finished = "after-await")) } })
    const b = createTask({ meta: { name: "b" }, run: { fn: () => finished } })

    beforeEach(() => ((finished = "before-await"), (lock = new Promise((resolve) => setImmediate(resolve)))))

    it("runs sequential steps one after another", async () => {
      const app = compose().step(a).step(b)
      const scope = await execute(app)

      expect(scope.get(b.result)).toBe("after-await")
    })

    it("starts concurrent branches together", async () => {
      const app = compose.concurrent().branch(a).branch(b)
      const scope = await execute(app)

      expect(scope.get(b.result)).toBe("before-await")
    })

    it("waits for every concurrent branch", async () => {
      const app = compose.concurrent().branch(a).branch(b)
      const scope = await execute(app)

      expect(scope.get(a.status)).toBe("done")
    })

    it("starts the members of an array step together", async () => {
      const app = compose().step([a, b])
      const scope = await execute(app)

      expect(scope.get(b.result)).toBe("before-await")
    })

    it("skips a task that reads a later step", async () => {
      const reader = createTask({ meta: { name: "reader" }, run: { fn: vi.fn(), context: b.result } })

      const app = compose().step(reader).step(b)
      const scope = await execute(app)

      expect(scope.get(reader.status)).toBe("skip")
    })

    it("skips a task that reads a concurrent sibling", async () => {
      const reader = createTask({ meta: { name: "reader" }, run: { fn: vi.fn(), context: b.result } })

      const app = compose().step([b, reader])
      const scope = await execute(app)

      expect(scope.get(reader.status)).toBe("skip")
    })

    it("runs the steps of a nested composer in sequence", async () => {
      const app = compose().step(compose().step(a).step(b))
      const scope = await execute(app)

      expect(scope.get(b.result)).toBe("after-await")
    })
  })
})
