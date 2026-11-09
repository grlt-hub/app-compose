import { compose, type ComposeEvent, type ComposeObserver } from "@compose"
import { createTask } from "@runnable"
import { identity, LIBRARY_NAME } from "@shared"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

describe("observer", () => {
  describe("registration", () => {
    it("keeps registrations ordered, including duplicates", async () => {
      const observe = vi.fn<(name: string) => void>()

      const first = () => observe("first")
      const second = () => observe("second")

      await compose().observe(first).observe(first).observe(second).run()

      expect(observe).toHaveBeenNthCalledWith(1, "first")
      expect(observe).toHaveBeenNthCalledWith(2, "first")
      expect(observe).toHaveBeenNthCalledWith(3, "second")
    })

    it("does not mutate the original composer", async () => {
      const observe = vi.fn<ComposeObserver>()
      const original = compose()

      original.observe(observe)

      await original.run()

      expect(observe).not.toHaveBeenCalled()
    })
  })

  describe("lifecycle", () => {
    it("captures ordered enter & exit", async () => {
      const observe = vi.fn<ComposeObserver>()
      const meta = { name: "app" }

      const task = createTask({ name: "alpha", run: { fn: () => "okay" } })

      const scope = await compose().observe(observe).meta(meta).step(task).run()

      expect(observe).toHaveBeenNthCalledWith(1, { node: "seq", scope, phase: "enter", meta }, [meta])
      expect(observe).toHaveBeenNthCalledWith(2, { node: "run", scope, phase: "enter", runnable: task }, [meta])
      expect(observe).toHaveBeenNthCalledWith(3, { node: "run", scope, phase: "exit", runnable: task }, [meta])
      expect(observe).toHaveBeenNthCalledWith(4, { node: "seq", scope, phase: "exit", meta }, [meta])
    })

    it("emits a concurrent step and its children", async () => {
      const observe = vi.fn<ComposeObserver>()
      const meta = { name: "app" }

      const a = createTask({ name: "a", run: { fn: () => "a" } })
      const b = createTask({ name: "b", run: { fn: () => "b" } })

      const scope = await compose().observe(observe).meta(meta).step([a, b]).run()

      expect(observe).toHaveBeenNthCalledWith(2, { node: "con", scope, phase: "enter" }, [meta]) // con outer
      expect(observe).toHaveBeenNthCalledWith(3, { node: "run", scope, phase: "enter", runnable: a }, [meta])
      expect(observe).toHaveBeenNthCalledWith(4, { node: "run", scope, phase: "enter", runnable: b }, [meta])
      expect(observe).toHaveBeenNthCalledWith(7, { node: "con", scope, phase: "exit" }, [meta]) // 5 + 2 = run exit
    })
  })

  describe("bubbling", () => {
    it("keeps path empty without meta", async () => {
      const observe = vi.fn<ComposeObserver>()

      await compose().observe(observe).run()

      expect(observe).toHaveBeenNthCalledWith(1, expect.anything(), [])
      expect(observe).toHaveBeenNthCalledWith(2, expect.anything(), [])
    })

    it("isolates between seq branches", async () => {
      const observe = vi.fn<ComposeObserver>()

      const inside = createTask({ name: "inside", run: { fn: () => "in" } })
      const outside = createTask({ name: "outside", run: { fn: () => "out" } })

      const step = compose().observe(observe).step(inside)

      await compose().step(step).step(outside).run()

      expect(observe).toHaveBeenCalledWith(expect.objectContaining({ runnable: inside }), [])
      expect(observe).not.toHaveBeenCalledWith(expect.objectContaining({ runnable: outside }), [])
    })

    it("captures bottom-up ordered path", async () => {
      const observer = { inner: vi.fn<ComposeObserver>(), outer: vi.fn<ComposeObserver>() }

      await compose()
        .observe(observer.outer)
        .meta({ name: "app" })
        .step(compose().observe(observer.inner).meta({ name: "inner" }))
        .run()

      expect(observer.inner).toHaveBeenNthCalledWith(1, expect.anything(), [{ name: "inner" }])
      expect(observer.outer).toHaveBeenNthCalledWith(2, expect.anything(), [{ name: "inner" }, { name: "app" }])
    })

    it("shares events with inner observers before outer observers", async () => {
      const marks = new WeakMap<ComposeEvent, string>()
      const observer = {
        inner: vi.fn<ComposeObserver>((event) => marks.set(event, "inner")),
        outer: vi.fn<ComposeObserver>((event) => marks.get(event)),
      }

      await compose().observe(observer.outer).step(compose().observe(observer.inner)).run()

      expect(observer.outer).toHaveNthReturnedWith(1, undefined) /* outer entry */
      expect(observer.outer).toHaveNthReturnedWith(2, "inner")
      expect(observer.outer).toHaveNthReturnedWith(3, "inner")
    })

    it("does not wait for inner observers to resume after await", async () => {
      const marks = new Map<ComposeEvent, string>()

      const observer = {
        inner: vi.fn<ComposeObserver>((event) => Promise.resolve().then(() => marks.set(event, "inner"))),
        outer: vi.fn<ComposeObserver>((event) => marks.get(event)),
      }

      await compose().observe(observer.outer).step(compose().observe(observer.inner)).run()

      expect(observer.outer).toHaveNthReturnedWith(2, undefined)
      expect(observer.outer).toHaveNthReturnedWith(3, undefined)

      expect(marks.size).toBe(2)
    })
  })

  describe("safety", () => {
    const error = vi.spyOn(console, "error").mockImplementation(identity)

    beforeEach(() => error.mockClear())
    afterAll(() => error.mockRestore())

    it("swallows observer error", async () => {
      const boom = new Error("boom")

      const observe = vi.fn<ComposeObserver>().mockThrow(boom)

      const task = createTask({ name: "alpha", run: { fn: () => "okay" } })

      const scope = await compose().observe(observe).step(task).run()

      const status = scope.get(task.status)

      expect(status).toBe("done")
      expect(error).toHaveBeenCalledWith(LIBRARY_NAME, boom)
    })

    it("swallows observer rejection", async () => {
      const boom = new Error("boom")
      const observe = vi.fn<ComposeObserver>().mockRejectedValue(boom)

      const task = createTask({ name: "alpha", run: { fn: () => "okay" } })

      const scope = await compose().observe(observe).step(task).run()
      const status = scope.get(task.status)

      expect(status).toBe("done")
      expect(error).toHaveBeenCalledWith(LIBRARY_NAME, boom)
    })
  })

  describe("scope", () => {
    it("exposes the result on run exit", async () => {
      const task = createTask({ name: "alpha", run: { fn: () => "okay" } })
      const observe = vi.fn<ComposeObserver>(({ scope }) => scope.get(task.result))

      await compose().observe(observe).step(task).run()

      expect(observe).toHaveNthReturnedWith(2, undefined)
      expect(observe).toHaveNthReturnedWith(3, "okay")
    })

    it("exposes the error on run exit", async () => {
      const boom = new Error("boom")
      const task = createTask({ name: "alpha", run: { fn: () => Promise.reject(boom) } })
      const observe = vi.fn<ComposeObserver>(({ scope }) => scope.get(task.error))

      await compose().observe(observe).step(task).run()

      expect(observe).toHaveNthReturnedWith(2, undefined)
      expect(observe).toHaveNthReturnedWith(3, boom)
    })
  })
})
