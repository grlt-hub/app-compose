import type { Spot } from "@computable"
import type { Runnable, Task, Wire } from "@runnable"
import type { ComposeObserver } from "./observer"

const Observer$ = Symbol("$observer")
const Children$ = Symbol("$children")

interface ComposerMeta {
  name?: string
}

type ReadonlyMeta = Readonly<Partial<ComposerMeta>>

declare namespace ComposeNode {
  type Seq = { readonly type: "seq"; readonly meta: ReadonlyMeta; [Children$]: Any[]; [Observer$]: ComposeObserver[] }
  type Con = { readonly type: "con"; readonly meta: ReadonlyMeta; [Children$]: Any[]; [Observer$]: ComposeObserver[] }
  type Run = { readonly type: "run"; readonly runnable: Runnable }
  type Any = Seq | Con | Run
}

type Registry = Map<symbol, unknown>
type ComposableKind = "task" | "wire"

type KnownRunnableMap = { task: Task<unknown>; wire: Wire }
type KnownRunnable = KnownRunnableMap[ComposableKind]

type Scope = { get: <T>(spot: Spot<T>) => T | undefined }

export { Observer$, Children$ }
export type { ComposableKind, ComposeNode, ComposerMeta, KnownRunnable, ReadonlyMeta, Registry, Scope }
