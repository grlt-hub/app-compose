import { Context$, Dispatch$, type Runnable, type RunnableInternal, type RunnableMeta } from "@runnable"
import type { ComposableKind, KnownRunnable } from "./definition"
import { resolve, type Dependency } from "./resolver"

type RunnableSpec = { kind: ComposableKind; meta: Readonly<RunnableMeta>; writes: symbol[]; dependencies: Dependency }

type RunnableRepr = Runnable | RunnableInternal
type ComposeAnalyzer = { get: (runnable: RunnableRepr) => RunnableSpec }

const analyze = (runnable: RunnableRepr): RunnableSpec => {
  const internal = runnable as RunnableInternal & KnownRunnable

  const writes = Object.getOwnPropertySymbols(internal[Dispatch$])
  const dependencies = resolve(internal[Context$])

  return { kind: internal.kind, meta: internal.meta, writes, dependencies }
}

const createAnalyzer = (): ComposeAnalyzer => {
  const cache = new WeakMap<RunnableRepr, RunnableSpec>()

  const get = (runnable: RunnableRepr): RunnableSpec => {
    const spec = cache.get(runnable) ?? analyze(runnable)
    return (cache.set(runnable, spec), spec)
  }

  return { get }
}

export { createAnalyzer, type ComposeAnalyzer, type RunnableSpec }
