import { Children$, compose, Node$, type ComposeEvent, type ComposeNode, type ComposeObserver } from "@compose"
import { createTask } from "@runnable"
import { identity, LIBRARY_NAME } from "@shared"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

describe("observer", () => {
  describe("registration", () => {
    const observe = vi.fn<(name: string) => void>()

    const first = () => observe("first")
    const second = () => observe("second")

    beforeEach(() => observe.mockClear())

    it("calls observers in registration order", async () => {
      await compose().observe(first).observe(second).run()

      expect(observe).toHaveBeenNthCalledWith(1, "first")
      expect(observe).toHaveBeenNthCalledWith(2, "second")
    })

    it("calls a repeated observer once per registration", async () => {
      await compose().observe(first).observe(first).observe(second).run()

      expect(observe).toHaveBeenNthCalledWith(2, "first")
      expect(observe).toHaveBeenNthCalledWith(3, "second")
    })

    it("leaves the original composer unobserved", async () => {
      const original = compose()

      original.observe(first)

      await original.run()

      expect(observe).not.toHaveBeenCalled()
    })
  })

  describe("lifecycle", () => {
    it("emits a concurrent unit around its branches", async () => {
      const observe = vi.fn<ComposeObserver>()

      const a = createTask({ meta: { name: "a" }, run: { fn: () => "a" } })
      const b = createTask({ meta: { name: "b" }, run: { fn: () => "b" } })

      const app = compose.concurrent().observe(observe).branch(a).branch(b)

      const root = app[Node$]

      const run = {
        a: { type: "run" as const, runnable: a },
        b: { type: "run" as const, runnable: b },
      }

      const scope = await app.run()

      expect(observe).toHaveBeenNthCalledWith(1, { type: "con", scope, phase: "enter", node: root }, [root])
      expect(observe).toHaveBeenCalledWith({ type: "run", scope, phase: "enter", node: run.a }, [run.a, root])
      expect(observe).toHaveBeenCalledWith({ type: "run", scope, phase: "enter", node: run.b }, [run.b, root])
      expect(observe).toHaveBeenNthCalledWith(6, { type: "con", scope, phase: "exit", node: root }, [root])
    })

    it("emits events in traversal order", async () => {
      const observe = vi.fn<ComposeObserver>()
      const meta = { name: "app" }

      const task = createTask({ meta: { name: "alpha" }, run: { fn: () => "okay" } })

      const app = compose().observe(observe).meta(meta).step(task)

      const root = app[Node$]
      const run: ComposeNode.Run = { type: "run", runnable: task }

      const scope = await app.run()

      expect(observe).toHaveBeenNthCalledWith(1, { type: "seq", scope, phase: "enter", node: root }, [root])
      expect(observe).toHaveBeenNthCalledWith(2, { type: "run", scope, phase: "enter", node: run }, [run, root])
      expect(observe).toHaveBeenNthCalledWith(3, { type: "run", scope, phase: "exit", node: run }, [run, root])
      expect(observe).toHaveBeenNthCalledWith(4, { type: "seq", scope, phase: "exit", node: root }, [root])
    })

    it("emits enter before a task checks enabled", async () => {
      const track = vi.fn<(step: string) => void>()
      const enabled = () => (track("enabled"), true)
      const task = createTask({ meta: { name: "task" }, enabled: { fn: enabled }, run: { fn: () => "okay" } })

      await compose()
        .observe(({ type, phase }) => type === "run" && track(phase))
        .step(task)
        .run()

      expect(track).toHaveBeenNthCalledWith(1, "enter")
      expect(track).toHaveBeenNthCalledWith(2, "enabled")
      expect(track).toHaveBeenNthCalledWith(3, "exit")
    })

    it("emits an array step around its members", async () => {
      const observe = vi.fn<ComposeObserver>()
      const meta = { name: "app" }

      const a = createTask({ meta: { name: "a" }, run: { fn: () => "a" } })
      const b = createTask({ meta: { name: "b" }, run: { fn: () => "b" } })

      const app = compose().observe(observe).meta(meta).step([a, b])

      const root = app[Node$]
      const con = root[Children$].find((node) => node.type === "con")

      const run = {
        a: { type: "run" as const, runnable: a },
        b: { type: "run" as const, runnable: b },
      }

      const path = {
        outer: [con, root],
        inner: { a: [run.a, con, root], b: [run.b, con, root] },
      }

      const scope = await app.run()

      expect(observe).toHaveBeenNthCalledWith(2, { type: "con", scope, phase: "enter", node: con }, path.outer) // con outer
      expect(observe).toHaveBeenNthCalledWith(3, { type: "run", scope, phase: "enter", node: run.a }, path.inner.a)
      expect(observe).toHaveBeenNthCalledWith(4, { type: "run", scope, phase: "enter", node: run.b }, path.inner.b)
      expect(observe).toHaveBeenNthCalledWith(7, { type: "con", scope, phase: "exit", node: con }, path.outer) // 5 + 2 = run exit
    })

    it("passes the same node on enter and exit", async () => {
      const task = createTask({ meta: { name: "alpha" }, run: { fn: () => "okay" } })

      const set = new WeakSet<ComposeNode.Any>()

      const observe = vi.fn<ComposeObserver>(({ node, phase }, [self]) =>
        phase === "enter" ? set.add(node) : set.has(node) && node === self,
      )

      await compose().observe(observe).step([task]).run()

      expect(observe).toHaveNthReturnedWith(4, true)
      expect(observe).toHaveNthReturnedWith(5, true)
      expect(observe).toHaveNthReturnedWith(6, true)
    })

    it("passes empty metadata for an unnamed composer", async () => {
      const observe = vi.fn<ComposeObserver>(({ node }) => ("meta" in node ? node.meta : undefined))

      await compose().observe(observe).step([]).run()

      expect(observe).toHaveNthReturnedWith(1, {})
      expect(observe).toHaveNthReturnedWith(2, {})
    })
  })

  describe("propagation", () => {
    it("skips events outside its composer", async () => {
      const inside = createTask({ meta: { name: "inside" }, run: { fn: () => "in" } })
      const outside = createTask({ meta: { name: "outside" }, run: { fn: () => "out" } })

      const map = new Map().set(inside, "inside").set(outside, "outside")

      const observe = vi.fn<ComposeObserver>(({ node }) => ("runnable" in node ? map.get(node.runnable) : undefined))

      const step = compose().observe(observe).step(inside)

      await compose().step(step).step(outside).run()

      expect(observe).toHaveReturnedWith("inside")
      expect(observe).not.toHaveReturnedWith("outside")
    })

    it("orders the path from the event's node to its own", async () => {
      const observer = { inner: vi.fn<ComposeObserver>(), outer: vi.fn<ComposeObserver>() }

      const leaf = compose()
      const inner = compose().observe(observer.inner).step(leaf)
      const outer = compose().observe(observer.outer).step(inner)

      const scope = await outer.run()

      const event = { type: "seq", scope, phase: "enter", node: leaf[Node$] }

      expect(observer.inner).toHaveBeenNthCalledWith(2, event, [leaf[Node$], inner[Node$]])
      expect(observer.outer).toHaveBeenNthCalledWith(3, event, [leaf[Node$], inner[Node$], outer[Node$]])
    })

    it("tells apart branches built from one composer", async () => {
      const home = createTask({ meta: { name: "home" }, run: { fn: () => "home" } })
      const about = createTask({ meta: { name: "about" }, run: { fn: () => "about" } })

      const page = compose().meta({ name: "page" })
      const branches = { home: page.step(home), about: page.step(about) }

      const map = new Map().set(branches.home[Node$], "home").set(branches.about[Node$], "about")
      const observe = vi.fn<ComposeObserver>((_, [__, parent]) => map.get(parent))

      await compose().observe(observe).step([branches.home, branches.about]).run()

      expect(observe).toHaveNthReturnedWith(4, "home")
      expect(observe).toHaveNthReturnedWith(6, "about")
    })

    it("passes one event to inner observers before outer ones", async () => {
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

    it("calls outer observers without awaiting inner ones", async () => {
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

  describe("failure", () => {
    const error = vi.spyOn(console, "error").mockImplementation(identity)

    beforeEach(() => error.mockClear())
    afterAll(() => error.mockRestore())

    it("isolates an observer that throws", async () => {
      const boom = new Error("boom")

      const observe = vi.fn<ComposeObserver>().mockThrow(boom)

      const task = createTask({ meta: { name: "alpha" }, run: { fn: () => "okay" } })

      const scope = await compose().observe(observe).step(task).run()

      const status = scope.get(task.status)

      expect(status).toBe("done")
      expect(error).toHaveBeenCalledWith(LIBRARY_NAME, boom)
    })

    it("isolates an observer that rejects", async () => {
      const boom = new Error("boom")
      const observe = vi.fn<ComposeObserver>().mockRejectedValue(boom)

      const task = createTask({ meta: { name: "alpha" }, run: { fn: () => "okay" } })

      const scope = await compose().observe(observe).step(task).run()
      const status = scope.get(task.status)

      expect(status).toBe("done")
      expect(error).toHaveBeenCalledWith(LIBRARY_NAME, boom)
    })
  })

  describe("scope", () => {
    it("exposes the result on run exit", async () => {
      const task = createTask({ meta: { name: "alpha" }, run: { fn: () => "okay" } })
      const observe = vi.fn<ComposeObserver>(({ scope }) => scope.get(task.result))

      await compose().observe(observe).step(task).run()

      expect(observe).toHaveNthReturnedWith(2, undefined)
      expect(observe).toHaveNthReturnedWith(3, "okay")
    })

    it("exposes the error on run exit", async () => {
      const boom = new Error("boom")
      const task = createTask({ meta: { name: "alpha" }, run: { fn: () => Promise.reject(boom) } })
      const observe = vi.fn<ComposeObserver>(({ scope }) => scope.get(task.error))

      await compose().observe(observe).step(task).run()

      expect(observe).toHaveNthReturnedWith(2, undefined)
      expect(observe).toHaveNthReturnedWith(3, boom)
    })
  })
})
