import { is } from "@is"
import { Context$, Dispatch$, type Runnable, type RunnableInternal } from "@runnable"
import type { ComposableKind, KnownRunnable } from "./definition"
import { resolve, type Dependency } from "./resolver"

type RunnableSpec = { type: ComposableKind; display: { name: string }; writes: symbol[]; dependencies: Dependency }

type RunnableRepr = Runnable | RunnableInternal
type ComposeAnalyzer = { get: (runnable: RunnableRepr) => RunnableSpec }

const analyze = (runnable: RunnableRepr): RunnableSpec => {
  const internal = runnable as RunnableInternal & KnownRunnable

  const writes = Object.getOwnPropertySymbols(internal[Dispatch$])
  const dependencies = resolve(internal[Context$])
  const name = is.task(internal) ? internal.meta.name : internal.name

  return { type: internal.kind, display: { name }, writes, dependencies }
}

const createAnalyzer = (): ComposeAnalyzer => {
  const cache = new WeakMap<RunnableRepr, RunnableSpec>()

  const get = (runnable: RunnableRepr): RunnableSpec => {
    const spec = cache.get(runnable) ?? analyze(runnable)
    return (cache.set(runnable, spec), spec)
  }

  return { get }
}

export { createAnalyzer }
