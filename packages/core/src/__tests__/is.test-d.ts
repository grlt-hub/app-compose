import { type Spot, type SpotValue, literal } from "@computable"
import { is } from "@is"
import { type Task, type TaskResult, createTask } from "@runnable"
import { describe, expectTypeOf, it } from "vitest"

describe("is.spot", () => {
  it("preserves the value type of a generic alternative", () => {
    const narrow = <T>(value: Spot<number> | T) => (is.spot(value) ? value : undefined)

    const result = narrow(literal("text"))

    type Result = SpotValue<NonNullable<typeof result>>
    expectTypeOf<Result>().toEqualTypeOf<number | "text">()
  })

  it("keeps a record that a projected Spot also fits", () => {
    const narrow = (value: Spot<string> | { a: Spot<number> }) => (is.spot(value) ? value : undefined)

    type Result = Spot<string> | ({ a: Spot<number> } & object & Spot<unknown>) | undefined
    expectTypeOf(narrow).returns.toEqualTypeOf<Result>()
  })
})

describe("is.task", () => {
  it("preserves the result type of a generic alternative", () => {
    const narrow = <T>(value: Task<number> | T) => (is.task(value) ? value : undefined)
    const task = createTask({ meta: { name: "text" }, run: { fn: () => "text" } })

    const result = narrow(task)

    type Result = TaskResult<typeof result>
    expectTypeOf<Result>().toEqualTypeOf<number | string>()
  })
})
