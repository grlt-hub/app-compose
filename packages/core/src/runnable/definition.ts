import type { SpotInternal } from "@computable"
import type { Eventual } from "@shared"

const Context$ = Symbol("$context")
const Execute$ = Symbol("$execute")
const Dispatch$ = Symbol("$dispatch")

type RunnableKind = "task"

type Runnable<T extends RunnableKind = RunnableKind> = {
  readonly [Execute$]: unknown

  readonly kind: T
  readonly meta: Readonly<RunnableMeta>
}

interface RunnableMeta {
  name: string
}

type RunnableExecute<T> = (ctx: unknown) => Eventual<T>
type RunnableDispatch<T> = Record<symbol, (value: T) => unknown>

// oxfmt-ignore
type RunnableInternal<T = unknown> = 
  & Runnable 
  & { [Context$]: SpotInternal<unknown>; [Execute$]: RunnableExecute<T>; [Dispatch$]: RunnableDispatch<T> }

export { Context$, Dispatch$, Execute$ }
export type { Runnable, RunnableKind, RunnableMeta, RunnableInternal, RunnableDispatch }
