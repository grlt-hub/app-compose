import { createTask, optional, spot, type Spot, type TaskStatus } from "@app-compose/core"
import { describe, expectTypeOf, it } from "vitest"
import { createQuantifier } from "../index"

type TaskValue<T> =
  | { status: "done"; result: T; error?: undefined }
  | { status: "fail"; result?: undefined; error: unknown }
  | { status: "skip"; result?: undefined; error?: undefined }

const quantifier = createQuantifier("every")

const login = createTask({ meta: { name: "login" }, run: { fn: () => ({ id: 1 }) } })
const logout = createTask({ meta: { name: "logout" }, run: { fn: () => ({ id: "2" }) } })
const userId = spot<number>("userId")
const sessionId = spot<string>("sessionId")

describe("createQuantifier", () => {
  it("returns Spot<boolean>", () => {
    const r = quantifier([login, logout], () => true)
    expectTypeOf(r).toEqualTypeOf<Spot<boolean>>()
  })

  describe("predicate state", () => {
    it("narrows task results and errors by status", () => {
      quantifier([login, logout], (s) => {
        expectTypeOf(s).toEqualTypeOf<TaskValue<{ id: number }> | TaskValue<{ id: string }>>()
        expectTypeOf(s.result).toEqualTypeOf<{ id: number } | { id: string } | undefined>()
        expectTypeOf(s.status).toEqualTypeOf<TaskStatus>()
        expectTypeOf(s.error).toEqualTypeOf<unknown>()

        if (s.status === "done") {
          expectTypeOf(s.result).toEqualTypeOf<{ id: number } | { id: string }>()
          expectTypeOf(s.error).toEqualTypeOf<undefined>()
        } else if (s.status === "fail") {
          expectTypeOf(s.result).toEqualTypeOf<undefined>()
          expectTypeOf(s.error).toEqualTypeOf<unknown>()
        } else {
          expectTypeOf(s.result).toEqualTypeOf<undefined>()
          expectTypeOf(s.error).toEqualTypeOf<undefined>()
        }
        return true
      })
    })

    it("provides tag value when list is all tags", () => {
      quantifier([userId, sessionId], (x) => {
        expectTypeOf(x).toEqualTypeOf<number | string>()
        return true
      })
    })

    it("provides union when list mixes tag and task", () => {
      quantifier([userId, login], (s) => {
        expectTypeOf(s).toEqualTypeOf<number | TaskValue<{ id: number }>>()
        return typeof s === "number" ? s > 1 : s.status === "done" && s.result.id < 5
      })
    })

    it("provides Spot value alongside task", () => {
      quantifier([login, optional(logout.result)], (x) => {
        expectTypeOf(x).toEqualTypeOf<TaskValue<{ id: number }> | { id: string } | undefined>()
        if (!x) return false
        return "status" in x ? x.status === "done" && x.result.id < 5 : x.id === "2"
      })
    })

    it("rejects predicate returning non-boolean", () => {
      // @ts-expect-error - predicate must return boolean
      quantifier([login, logout], (s) => s.status)
    })
  })

  describe("list", () => {
    it("rejects non Task/Tag/Spot items", () => {
      // @ts-expect-error - plain values are not allowed
      quantifier([1, 2], () => true)
    })
  })
})

describe("createQuantifier.status", () => {
  it("returns Spot<boolean>", () => {
    const r = quantifier.status([login, logout], "done")
    expectTypeOf(r).toEqualTypeOf<Spot<boolean>>()
  })

  it("accepts list of optional status spots", () => {
    const r = quantifier.status([optional(login.status), optional(logout.status)], "done")
    expectTypeOf(r).toEqualTypeOf<Spot<boolean>>()
  })

  it("restricts status to TaskStatus", () => {
    // @ts-expect-error - "running" is not a valid TaskStatus
    quantifier.status([login], "running")
  })

  it("rejects tags in the list", () => {
    // @ts-expect-error - tags are not allowed in .status
    quantifier.status([userId, login], "done")
  })
})
