import type { SpotContext, SpotToContext } from "@computable"
import { build, literal, Missing$, reference, type Spot, type SpotProvider } from "@computable"
import { T, type Eventual } from "@shared"
import { Context$, Dispatch$, Execute$, type Runnable, type RunnableInternal, type RunnableMeta } from "./definition"

type WithContext<Context, Return> =
  | { fn: () => Return; context?: never }
  | { fn: (ctx: NoInfer<SpotToContext<Context>>) => Return; context: Context & SpotContext<Context> }

type TaskConfig<RunResult, RunContext, EnabledContext> = {
  meta: RunnableMeta
  run: WithContext<RunContext, RunResult>
  enabled?: WithContext<EnabledContext, Eventual<boolean>>
}

type Task<R> = {
  readonly result: SpotProvider<R>
  readonly status: Spot<TaskStatus>
  readonly error: Spot<unknown>
} & Runnable<"task">

type TaskResult<T> = T extends Task<infer R> ? R : never
type TaskStatus = "done" | "fail" | "skip"
type TaskExecutionValue<R> = { status: "done"; value: R } | { status: "fail"; error: unknown } | { status: "skip" }

const dispatch = {
  result: <R>(result: TaskExecutionValue<R>) => (result.status === "done" ? result.value : Missing$),
  status: <R>(result: TaskExecutionValue<R>) => result.status,
  error: <R>(result: TaskExecutionValue<R>) => (result.status === "fail" ? result.error : Missing$),
}

const createTask = <
  TargetResult = unknown,
  RunContext = void,
  EnabledContext = void,
  RunResult extends Eventual<TargetResult> = Eventual<TargetResult>,
>(
  config: TaskConfig<RunResult, RunContext, EnabledContext>,
): Task<Awaited<RunResult>> => {
  const id = {
    result: Symbol(`Task[${config.meta.name}]::result`),
    status: Symbol(`Task[${config.meta.name}]::status`),
    error: Symbol(`Task[${config.meta.name}]::error`),
  }

  const context = {
    run: config.run.context ?? literal(undefined),
    enabled: config.enabled?.context ?? literal(undefined),
  }

  type Return = Awaited<RunResult>
  type ExecutionResult = TaskExecutionValue<Return>
  type ExecutionContext = { run: SpotToContext<RunContext>; enabled: SpotToContext<EnabledContext> } | typeof Missing$

  const runnable: RunnableInternal<ExecutionResult> & Task<Return> = {
    kind: "task",
    meta: Object.freeze(config.meta),

    result: reference.lensed<Return>(id.result),
    status: reference<TaskStatus>(id.status),
    error: reference<unknown>(id.error),

    [Context$]: build(context),
    [Execute$]: async (built: unknown) => {
      const ctx = built as ExecutionContext
      if (ctx === Missing$) return { status: "skip" }

      try {
        const enabled = await /* USERLAND */ (config.enabled?.fn ?? T)(ctx.enabled)
        if (!enabled) return { status: "skip" }
      } catch (error) {
        return { status: "fail", error }
      }

      try {
        const value = await /* USERLAND */ config.run.fn(ctx.run)
        return { status: "done", value }
      } catch (error) {
        return { status: "fail", error }
      }
    },
    [Dispatch$]: { [id.result]: dispatch.result, [id.status]: dispatch.status, [id.error]: dispatch.error },
  }

  return runnable
}

export { createTask, type Task, type TaskResult, type TaskStatus }
