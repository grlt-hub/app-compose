import { type Spot, type SpotValue, literal, optional, spot, wire } from "@computable"
import { type Task, type TaskStatus, createTask } from "@runnable"
import { describe, expectTypeOf, it } from "vitest"

const meta = { name: "test" }
const dependency = createTask({ meta: { name: "dependency" }, run: { fn: () => null } })

describe("createTask", () => {
  describe("meta", () => {
    const run = { fn: () => null }

    it("requires a string name", () => {
      expectTypeOf(createTask<number>)
        .parameter(0)
        .toHaveProperty("meta")
        .toHaveProperty("name")
        .toEqualTypeOf<string>()
    })

    it("rejects a config without metadata", () => {
      // @ts-expect-error - meta is required
      const task = createTask({ run })

      expectTypeOf(task).toExtend<Task<unknown>>()
    })

    it("rejects metadata without a name", () => {
      // @ts-expect-error - meta.name is required
      const task = createTask({ meta: {}, run })

      expectTypeOf(task).toExtend<Task<unknown>>()
    })
  })

  describe("result", () => {
    it("resolves mixed sync and async returns", () => {
      const fn = (): number | Promise<string> => Promise.resolve("x")

      const task = createTask({ meta, run: { fn } })

      expectTypeOf(task).toEqualTypeOf<Task<number | string>>()
    })

    it("accepts sync and async returns for an explicit result", () => {
      const fn = (): number | Promise<number> => Promise.resolve(42)

      const task = createTask<number>({ meta, run: { fn } })

      expectTypeOf(task).toEqualTypeOf<Task<number>>()
    })

    it("unwraps an explicit promise result", () => {
      const fn = () => Promise.resolve(42)

      const task = createTask<Promise<number>>({ meta, run: { fn } })

      expectTypeOf(task).toEqualTypeOf<Task<number>>()
    })

    it("rejects a return that does not fit the explicit result", () => {
      // @ts-expect-error - a string does not fit the declared number
      const task = createTask<number>({ meta, run: { fn: () => Promise.resolve("x") } })

      expectTypeOf(task).toExtend<Task<unknown>>()
    })
  })

  describe("run.context", () => {
    it("is optional when fn takes no argument", () => {
      const task = createTask({ meta, run: { fn: () => null } })

      expectTypeOf(task).toEqualTypeOf<Task<null>>()
    })

    it("resolves a Spot", () => {
      const task = createTask({ meta, run: { context: literal(true), fn: (ctx) => ctx } })

      expectTypeOf(task).toEqualTypeOf<Task<true>>()
    })

    it("resolves a Spot of a union", () => {
      const task = createTask({ meta, run: { context: literal<1 | 2>(1), fn: (ctx) => ctx } })

      expectTypeOf(task).toEqualTypeOf<Task<1 | 2>>()
    })

    it("resolves a Spot of a tuple as readonly", () => {
      const task = createTask({ meta, run: { context: literal(["a", 1]), fn: (ctx) => ctx } })

      expectTypeOf(task).toEqualTypeOf<Task<readonly ["a", 1]>>()
    })

    it("resolves a task Spot", () => {
      const task = createTask({ meta, run: { context: dependency.status, fn: (ctx) => ctx } })

      expectTypeOf(task).toEqualTypeOf<Task<TaskStatus>>()
    })

    it("resolves a record of Spots", () => {
      const task = createTask({ meta, run: { context: { a: dependency.status }, fn: (ctx) => ctx } })

      expectTypeOf(task).toEqualTypeOf<Task<{ a: TaskStatus }>>()
    })

    it("resolves a nested record", () => {
      const task = createTask({
        meta,
        run: {
          context: { statuses: [dependency.status, dependency.status] },
          fn: (ctx) => ctx,
        },
      })

      expectTypeOf(task).toEqualTypeOf<Task<{ statuses: [TaskStatus, TaskStatus] }>>()
    })

    it("resolves an array literal of Spots as a tuple", () => {
      const task = createTask({ meta, run: { context: [dependency.status, dependency.status], fn: (ctx) => ctx } })

      expectTypeOf(task).toEqualTypeOf<Task<[TaskStatus, TaskStatus]>>()
    })

    it("resolves a readonly tuple of Spots", () => {
      const context = [literal("a"), literal(1)] as const

      const task = createTask({ meta, run: { context, fn: (ctx) => ctx } })

      expectTypeOf(task).toEqualTypeOf<Task<readonly ["a", 1]>>()
    })

    it("resolves an array variable as an array", () => {
      const context: Spot<number>[] = [literal(42)]

      const task = createTask({ meta, run: { context, fn: (ctx) => ctx } })

      expectTypeOf(task).toEqualTypeOf<Task<number[]>>()
    })

    it("accepts an interface", () => {
      interface Input {
        value: Spot<number>
      }

      const context: Input = { value: literal(42) }

      const task = createTask({ meta, run: { context, fn: (ctx) => ctx.value } })

      expectTypeOf(task).toEqualTypeOf<Task<number>>()
    })

    it("accepts a union of Spots", () => {
      const create = (context: Spot<number> | Spot<string>) => createTask({ meta, run: { context, fn: (ctx) => ctx } })

      const task = create(literal(42))

      expectTypeOf(task).toEqualTypeOf<Task<number | string>>()
    })

    it("accepts a generic Spot", () => {
      const create = <S extends Spot<unknown>>(x: S) =>
        createTask({ meta, run: { context: { x }, fn: (ctx) => ctx.x } })

      const task = create(literal<number>(42))

      expectTypeOf(task).toEqualTypeOf<Task<number>>()
    })

    it("rejects bare values", () => {
      // @ts-expect-error - bare primitive not allowed
      const task = createTask({ meta, run: { fn: () => null, context: 1 } })

      expectTypeOf(task).toExtend<Task<null>>()
    })

    it("reads a tag directly", () => {
      const total = spot<number>("total")

      const task = createTask({ meta, run: { context: total, fn: (value) => value } })

      expectTypeOf(task).toEqualTypeOf<Task<number>>()
    })

    it("rejects a wire", () => {
      const total = spot<number>("total")
      const link = wire({ source: literal(1), target: total })

      const task = createTask({
        meta,
        run: {
          fn: () => null,
          // @ts-expect-error - a wire is not a Spot
          context: { link },
        },
      })

      expectTypeOf(task).toExtend<Task<null>>()
    })

    it("rejects a task", () => {
      const task = createTask({
        meta,
        run: {
          fn: () => null,
          // @ts-expect-error - a task is not a Spot, its result is
          context: { dependency },
        },
      })

      expectTypeOf(task).toExtend<Task<null>>()
    })

    it("rejects symbol keys", () => {
      const key = Symbol()

      const task = createTask({
        meta,
        run: {
          fn: () => null,
          // @ts-expect-error - symbol keys are not read
          context: { [key]: literal(42) },
        },
      })

      expectTypeOf(task).toExtend<Task<null>>()
    })

    it("rejects a Spot that does not fit fn", () => {
      // @ts-expect-error - string not assignable to boolean
      const task = createTask({ meta, run: { fn: (_: boolean) => null, context: literal("x") } })

      expectTypeOf(task).toExtend<Task<null>>()
    })

    it("rejects fn with an argument and no context", () => {
      // @ts-expect-error - fn takes an argument, so a context is required
      const task = createTask({ meta, run: { fn: (_) => null } })

      expectTypeOf(task).toExtend<Task<unknown>>()
    })
  })

  describe("enabled.context", () => {
    const run = { fn: () => null }

    it("is optional when fn takes no argument", () => {
      const task = createTask({ meta, run, enabled: { fn: () => true } })

      expectTypeOf(task).toEqualTypeOf<Task<null>>()
    })

    it("resolves a Spot", () => {
      createTask({ meta, run, enabled: { context: literal(1), fn: (ctx) => expectTypeOf(ctx).toEqualTypeOf<1>() } })
    })

    it("resolves a record with an optional Spot", () => {
      type Expected = { a: TaskStatus; b: TaskStatus | undefined }

      createTask({
        meta,
        run,
        enabled: {
          context: { a: dependency.status, b: optional(dependency.status) },
          fn: (ctx) => expectTypeOf(ctx).toEqualTypeOf<Expected>(),
        },
      })
    })

    it("rejects bare values", () => {
      const task = createTask({
        meta,
        run,
        enabled: {
          fn: () => true,
          // @ts-expect-error - bare primitive not allowed
          context: 1,
        },
      })

      expectTypeOf(task).toExtend<Task<null>>()
    })

    it("rejects nested bare values", () => {
      const task = createTask({
        meta,
        run,
        enabled: {
          fn: () => true,
          // @ts-expect-error - nested bare values not allowed
          context: { a: [1, 2] },
        },
      })

      expectTypeOf(task).toExtend<Task<null>>()
    })
  })
})

describe("Task", () => {
  const task = createTask({ meta, run: { fn: () => "result" as const } })

  it("exposes its result as a Spot", () => {
    expectTypeOf(task.result).toEqualTypeOf<Spot<"result">>()
  })

  it("exposes its status as a Spot", () => {
    expectTypeOf(task.status).toEqualTypeOf<Spot<TaskStatus>>()
  })

  it("exposes its error as an unknown Spot", () => {
    expectTypeOf(task.error).toEqualTypeOf<Spot<unknown>>()
  })

  it("unwraps its result through SpotValue", () => {
    expectTypeOf<SpotValue<typeof task.result>>().toEqualTypeOf<"result">()
  })
})
