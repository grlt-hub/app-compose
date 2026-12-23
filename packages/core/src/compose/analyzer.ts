import { BrokenLink$, type LinkTable, type SpotInternal, Wire$ } from "@computable"
import { Context$, Dispatch$, type Runnable, type RunnableInternal } from "@runnable"
import { Children$, type ComposeNode, Link$ } from "./definition"
import { type SpotAnalysis, createResolver } from "./resolver"

type RunnableSpec = { requires: SpotAnalysis; provides: readonly symbol[] }

type ComposeAnalyzer = {
  link: LinkTable
  analyze: (runnable: Runnable) => RunnableSpec
}

const createAnalyzer = (root: ComposeNode.Any): ComposeAnalyzer => {
  const linkTable = createLinkTable(root)
  const spotTable = new Map<symbol, SpotAnalysis>()
  const specCache = new WeakMap<Runnable, RunnableSpec>()

  const resolve = createResolver(linkTable, spotTable)

  const analyze = (runnable: Runnable): RunnableSpec => specCache.get(runnable) ?? specify(runnable)

  const specify = (runnable: Runnable): RunnableSpec => {
    const internal = runnable as RunnableInternal

    const requires = resolve(internal[Context$])
    const provides = Object.getOwnPropertySymbols(internal[Dispatch$])
    const spec = { requires, provides }

    return (specCache.set(runnable, spec), spec)
  }

  return { link: linkTable, analyze }
}

const createLinkTable = (root: ComposeNode.Any): LinkTable => {
  const table = new Map<symbol, SpotInternal | typeof BrokenLink$>()

  const traverse = (node: ComposeNode.Any) => {
    if (node.type === "run") return

    for (const wire of node[Link$])
      for (const [target, source] of wire[Wire$]) table.set(target, table.has(target) ? BrokenLink$ : source)

    for (const child of node[Children$]) traverse(child)
  }

  traverse(root)

  return table
}

export { createAnalyzer, type ComposeAnalyzer, type RunnableSpec }
