import type { Spot } from "@computable"
import type { Runnable, Task, Wire } from "@runnable"
import type { ComposeObserver } from "./observer"

const Observer$ = Symbol("$observer")
const Children$ = Symbol("$children")

interface ComposerMeta {
  name?: string
}

type ComposeNodeSeq = { type: "seq"; meta?: ComposerMeta; [Children$]: ComposeNode[]; [Observer$]: ComposeObserver[] }
type ComposeNodeCon = { type: "con"; meta?: ComposerMeta; [Children$]: ComposeNode[]; [Observer$]: ComposeObserver[] }
type ComposeNodeRun = { type: "run"; value: Runnable }

type ComposeNode = ComposeNodeSeq | ComposeNodeCon | ComposeNodeRun
type ComposeInner = ComposeNodeCon | ComposeNodeSeq

type Registry = Map<symbol, unknown>
type ComposableKind = "task" | "wire"

type KnownRunnableMap = { task: Task<unknown>; wire: Wire }
type KnownRunnable = KnownRunnableMap[ComposableKind]

type Scope = { get: <T>(spot: Spot<T>) => T | undefined }

export { Observer$, Children$ }
export type { ComposableKind, ComposeInner, ComposeNode, ComposerMeta, KnownRunnable, Registry, Scope }
