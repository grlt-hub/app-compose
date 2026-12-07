import { literal, optional, type Spot, type SpotValue } from "@computable"
import { createTask, type Task, type TaskStatus } from "@runnable"
import { describe, expectTypeOf, it } from "vitest"

describe("createTask", () => {
  describe("meta", () => {
    const run = { fn: () => null }

    it("requires a name", () => {
      createTask({ meta: { name: "test" }, run })

      // @ts-expect-error - meta is required
      createTask({ run })
      // @ts-expect-error - meta.name is required
      createTask({ meta: {}, run })

      expectTypeOf(createTask<number>)
        .parameter(0)
        .toHaveProperty("meta")
        .toHaveProperty("name")
        .toEqualTypeOf<string>()
    })
  })

  describe("result inference", () => {
    it("resolves mixed sync and async returns", () => {
      const fn = (): number | Promise<string> => Promise.resolve("x")

      const task = createTask({ meta: { name: "test" }, run: { fn } })

      expectTypeOf(task).toEqualTypeOf<Task<number | string>>()
    })

    it("accepts sync and async returns for an explicit final result", () => {
      const fn = (): number | Promise<number> => Promise.resolve(42)

      const task = createTask<number>({ meta: { name: "test" }, run: { fn } })

      expectTypeOf(task).toEqualTypeOf<Task<number>>()
    })

    it("normalizes explicit promise types", () => {
      const fn = () => Promise.resolve(42)

      const task = createTask<Promise<number>>({ meta: { name: "test" }, run: { fn } })

      expectTypeOf(task).toEqualTypeOf<Task<number>>()
    })

    it("rejects a target vs run type mismatch", () => {
      const config = { meta: { name: "test" }, run: { fn: () => Promise.resolve("x") } }

      const create = createTask<number>

      type Arg = typeof create extends (arg: infer T) => any ? T : never
      expectTypeOf(config).not.toExtend<Arg>()
    })
  })

  describe("run.context", () => {
    it("is optional when fn has no params", () => {
      const task = createTask({ meta: { name: "test" }, run: { fn: () => null } })
      expectTypeOf(task).toExtend<Task<null>>()
    })

    it("provides Spot for whole context", () => {
      const a = createTask({
        meta: { name: "test" },
        run: {
          context: literal(true),
          fn: (ctx) => expectTypeOf(ctx).toEqualTypeOf<true>(),
        },
      })

      expectTypeOf(a).toExtend<Task<true>>()

      const b = createTask({
        meta: { name: "test" },
        run: {
          context: literal<1 | 2>(1),
          fn: (ctx) => expectTypeOf(ctx).toEqualTypeOf<1 | 2>(),
        },
      })

      expectTypeOf(b).toExtend<Task<true>>()
    })

    it("provides literal tuple preserving readonly", () => {
      const a = createTask({
        meta: { name: "test" },
        run: {
          context: literal(["a", 1]),
          fn: (ctx) => expectTypeOf(ctx).toEqualTypeOf<readonly ["a", 1]>(),
        },
      })

      expectTypeOf(a).toExtend<Task<true>>()

      const b = createTask({
        meta: { name: "test" },
        run: {
          context: [literal("a"), literal(1)] as const,
          fn: (ctx) => expectTypeOf(ctx).toEqualTypeOf<readonly ["a", 1]>(),
        },
      })

      expectTypeOf(b).toExtend<Task<true>>()
    })

    it("provides nested shape with task references", () => {
      const dependency = createTask({ meta: { name: "dep" }, run: { fn: () => null } })

      const a = createTask({
        meta: { name: "test" },
        run: {
          context: [dependency.status, dependency.status],
          fn: (ctx) => expectTypeOf(ctx).toEqualTypeOf<[TaskStatus, TaskStatus]>(),
        },
      })

      expectTypeOf(a).toExtend<Task<true>>()

      const b = createTask({
        meta: { name: "test" },
        run: {
          fn: (ctx) => expectTypeOf(ctx).toEqualTypeOf<{ statuses: [TaskStatus, TaskStatus] }>(),
          context: { statuses: [dependency.status, dependency.status] },
        },
      })

      expectTypeOf(b).toExtend<Task<true>>()
    })

    it("preserves array variables", () => {
      const context: Spot<number>[] = [literal(42)]

      const task = createTask({ meta: { name: "test" }, run: { context, fn: (ctx) => ctx } })

      expectTypeOf(task).toEqualTypeOf<Task<number[]>>()
    })

    it("accepts interface contexts", () => {
      interface Input {
        value: Spot<number>
      }

      const context: Input = { value: literal(42) }

      const task = createTask({ meta: { name: "test" }, run: { context, fn: (ctx) => ctx.value } })

      expectTypeOf(task).toEqualTypeOf<Task<number>>()
    })

    it("accepts a union of Spot inputs", () => {
      const create = (context: Spot<number> | Spot<string>) =>
        createTask({ meta: { name: "test" }, run: { context, fn: (ctx) => ctx } })

      const task = create(literal(42))

      expectTypeOf(task).toEqualTypeOf<Task<number | string>>()
    })

    it("rejects bare values", () => {
      // @ts-expect-error - bare primitive not allowed
      const task = createTask({ meta: { name: "test" }, run: { fn: () => null, context: 1 } })

      expectTypeOf(task).toExtend<Task<null>>()
    })

    it("rejects symbol keys", () => {
      const key = Symbol()

      const task = createTask({
        meta: { name: "test" },
        run: {
          fn: () => null,
          context: {
            value: literal(42),
            // @ts-expect-error - symbol keys are not read
            [key]: literal(42),
          },
        },
      })

      expectTypeOf(task).toExtend<Task<null>>()
    })

    it("rejects mismatched types", () => {
      // @ts-expect-error - string not assignable to boolean
      const a = createTask({ meta: { name: "test" }, run: { fn: (_: boolean) => null, context: literal("x") } })
      expectTypeOf(a).toExtend<Task<null>>()

      // @ts-expect-error - empty context
      createTask({ meta: { name: "test" }, run: { fn: (_) => null } })
    })

    it("infers fn type from context", () => {
      const dep = createTask({ meta: { name: "dep" }, run: { fn: () => null } })

      createTask({
        meta: { name: "test" },
        run: {
          context: dep.status,
          fn: (ctx) => expectTypeOf(ctx).toEqualTypeOf<TaskStatus>(),
        },
      })
    })

    it("fn receives context", () => {
      const dep = createTask({ meta: { name: "dep" }, run: { fn: () => null } })

      createTask({
        meta: { name: "test" },
        run: {
          context: { a: dep.status },
          fn: (ctx) => expectTypeOf(ctx).toEqualTypeOf<{ a: TaskStatus }>(),
        },
      })
    })
  })

  describe("enabled.context", () => {
    const fn = () => null

    it("is optional when fn has no params", () => {
      const task = createTask({ meta: { name: "test" }, run: { fn }, enabled: { fn: () => true } })

      expectTypeOf(task).toExtend<Task<null>>()
    })

    it("infers context type in fn", () => {
      createTask({
        meta: { name: "test" },
        run: { fn },
        enabled: { fn: (ctx) => expectTypeOf(ctx).toEqualTypeOf<1>(), context: literal(1) },
      })
    })

    it("infers shape context with optional", () => {
      const dep = createTask({ meta: { name: "dep" }, run: { fn } })

      createTask({
        meta: { name: "test" },
        run: { fn },
        enabled: {
          fn: (ctx) => expectTypeOf(ctx).toEqualTypeOf<{ a: TaskStatus; b: TaskStatus | undefined }>(),
          context: { a: dep.status, b: optional(dep.status) },
        },
      })
    })

    it("rejects bare values", () => {
      const a = createTask({
        meta: { name: "test" },
        run: { fn },
        enabled: {
          fn: () => true,
          // @ts-expect-error - bare primitive not allowed
          context: 1,
        },
      })

      expectTypeOf(a).toExtend<Task<null>>()

      const b = createTask({
        meta: { name: "test" },
        run: { fn },
        enabled: {
          fn: () => true,
          context: {
            // @ts-expect-error - nested bare values not allowed
            a: [1, 2],
          },
        },
      })

      expectTypeOf(b).toExtend<Task<null>>()
    })
  })

  describe("task properties", () => {
    const task = createTask({ meta: { name: "test" }, run: { fn: () => "result" as const } })

    it("result has inferred Spot type", () => {
      expectTypeOf(task.result).toEqualTypeOf<Spot<"result">>()
    })

    it("status is Spot<TaskStatus>", () => {
      expectTypeOf(task.status).toEqualTypeOf<Spot<TaskStatus>>()
    })

    it("error is Spot<unknown>", () => {
      expectTypeOf(task.error).toEqualTypeOf<Spot<unknown>>()
    })

    it("SpotValue unwraps result", () => {
      expectTypeOf<SpotValue<typeof task.result>>().toEqualTypeOf<"result">()
    })
  })
})
