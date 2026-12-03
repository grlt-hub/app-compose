import { compose, createTask, createWire, literal, optional, tag } from "@app-compose/core"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { when } from "../index"

beforeEach(() => vi.spyOn(console, "warn").mockImplementation(() => {}))

describe("when.some", () => {
  it("returns true when predicate holds for at least one task", async () => {
    const login = createTask({ meta: { name: "login" }, run: { fn: () => ({ id: 1 }) } })
    const logout = createTask({ meta: { name: "logout" }, run: { fn: () => ({ id: 99 }) } })

    const result = when.some([login, logout], (s) => s.result.id < 5)

    const scope = await compose().step(login).step(logout).run()

    expect(scope.get(result.context)).toBe(true)
  })

  it("returns false when predicate fails for all tasks", async () => {
    const login = createTask({ meta: { name: "login" }, run: { fn: () => ({ id: 10 }) } })
    const logout = createTask({ meta: { name: "logout" }, run: { fn: () => ({ id: 99 }) } })

    const result = when.some([login, logout], (s) => s.result.id < 5)

    const scope = await compose().step(login).step(logout).run()

    expect(scope.get(result.context)).toBe(false)
  })

  it("returns true when predicate holds for at least one tag", async () => {
    const userId = tag<number>("userId")
    const sessionId = tag<number>("sessionId")

    const result = when.some([userId, sessionId], (x) => x > 0)

    const scope = await compose()
      .step(createWire({ meta: { name: "userId" }, source: literal(1), target: userId }))
      .step(createWire({ meta: { name: "sessionId" }, source: literal(-1), target: sessionId }))
      .run()

    expect(scope.get(result.context)).toBe(true)
  })

  it("returns false when predicate fails for all tags", async () => {
    const userId = tag<number>("userId")
    const sessionId = tag<number>("sessionId")

    const result = when.some([userId, sessionId], (x) => x > 0)

    const scope = await compose()
      .step(createWire({ meta: { name: "userId" }, source: literal(-1), target: userId }))
      .step(createWire({ meta: { name: "sessionId" }, source: literal(-2), target: sessionId }))
      .run()

    expect(scope.get(result.context)).toBe(false)
  })

  it("supports mixed tags and tasks in the list", async () => {
    const userId = tag<number>("userId")
    const login = createTask({ meta: { name: "login" }, run: { fn: () => ({ id: 7 }) } })

    const result = when.some([userId, login], (s) => (typeof s === "number" ? s > 0 : s.result.id < 10))

    const scope = await compose()
      .step(createWire({ meta: { name: "userId" }, source: literal(-1), target: userId }))
      .step(login)
      .run()

    expect(scope.get(result.context)).toBe(true)
  })

  it("supports Spot in the list alongside tasks", async () => {
    const login = createTask({ meta: { name: "login" }, run: { fn: () => ({ id: 99 }) } })
    const logout = createTask({ meta: { name: "logout" }, run: { fn: () => ({ id: 2 }) } })

    const result = when.some([login, optional(logout.result)], (x) => {
      if (!x) return false
      return "result" in x ? x.result.id < 5 : x.id < 5
    })

    const scope = await compose().step(login).step(logout).run()

    expect(scope.get(result.context)).toBe(true)
  })
})

describe("when.some.status", () => {
  it("returns true when at least one task reaches the given status", async () => {
    const login = createTask({ meta: { name: "login" }, run: { fn: () => ({ id: 1 }) } })
    const broken = createTask({ meta: { name: "broken" }, run: { fn: () => Promise.reject(new Error("boom")) } })

    const result = when.some.status([login, broken], "done")

    const scope = await compose().step(login).step(broken).run()

    expect(scope.get(result.context)).toBe(true)
  })

  it("returns false when no task matches the status", async () => {
    const broken1 = createTask({ meta: { name: "broken1" }, run: { fn: () => Promise.reject(new Error("a")) } })
    const broken2 = createTask({ meta: { name: "broken2" }, run: { fn: () => Promise.reject(new Error("b")) } })

    const result = when.some.status([broken1, broken2], "done")

    const scope = await compose().step(broken1).step(broken2).run()

    expect(scope.get(result.context)).toBe(false)
  })

  it("matches against the given status (fail)", async () => {
    const login = createTask({ meta: { name: "login" }, run: { fn: () => ({ id: 1 }) } })
    const broken = createTask({ meta: { name: "broken" }, run: { fn: () => Promise.reject(new Error("boom")) } })

    const result = when.some.status([login, broken], "fail")

    const scope = await compose().step(login).step(broken).run()

    expect(scope.get(result.context)).toBe(true)
  })

  it("matches against the given status (skip)", async () => {
    const login = createTask({ meta: { name: "login" }, run: { fn: () => ({ id: 1 }) } })
    const skipped = createTask({ meta: { name: "skipped" }, run: { fn: () => 1 }, enabled: { fn: () => false } })

    const result = when.some.status([login, skipped], "skip")

    const scope = await compose().step(login).step(skipped).run()

    expect(scope.get(result.context)).toBe(true)
  })

  it("supports optional status spots in the list", async () => {
    const login = createTask({ meta: { name: "login" }, run: { fn: () => ({ id: 1 }) } })
    const logout = createTask({ meta: { name: "logout" }, run: { fn: () => ({ id: 2 }) } })

    const result = when.some.status([optional(login.status), optional(logout.status)], "done")

    const scope = await compose().step(login).step(logout).run()

    expect(scope.get(result.context)).toBe(true)
  })

  it("supports optional status spots in the list (with skip)", async () => {
    const login = createTask({ meta: { name: "login" }, run: { fn: () => ({ id: 1 }) } })
    const logout = createTask({ meta: { name: "logout" }, run: { fn: () => ({ id: 2 }) } })

    const result = when.some.status([optional(login.status), optional(logout.status)], "done")

    const scope = await compose().step(login).run()

    expect(scope.get(result.context)).toBe(true)
  })
})
