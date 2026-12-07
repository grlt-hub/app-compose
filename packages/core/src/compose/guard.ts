import type { AnyShape } from "@shared"
import { createAnalyzer, type ComposeAnalyzer, type RunnableSpec } from "./analyze"
import { Children$, type ComposeNode, type ReadonlyMeta, type RunnableKind } from "./definition"

type GuardHandler = Record<"warn" | "error", (message: string) => void>
type GuardConfig = { handler: GuardHandler }

const createGuard = ({ handler }: GuardConfig) => {
  const notify = createNotifier(handler)
  const analyzer = createAnalyzer()

  return (root: ComposeNode.Any) => {
    const runtime = { root, analyzer, notify }

    return (guard(runtime, duplicate), guard(runtime, unsatisfied), guard(runtime, unused))
  }
}

type Stack = { index?: number; node: ComposeNode.Any }[]
type TraversalState = { stack: Stack; scope: ReadonlySet<symbol> }
type VisitorState<T extends AnyShape> = T & { notify: Notifier }

type Visitor<T extends AnyShape> = {
  enter: () => T
  visit: (spec: RunnableSpec, state: TraversalState, ctx: VisitorState<T>) => void
  exit: (ctx: VisitorState<T>) => void
}

const duplicate: Visitor<{ seen: Set<symbol> }> = {
  enter: () => ({ seen: new Set() }),
  visit: ({ kind, meta, writes }, { stack }, ctx) => {
    if (writes.some((id) => ctx.seen.has(id))) ctx.notify.duplicate({ kind, name: meta.name, stack })

    for (const id of writes) ctx.seen.add(id)
  },
  exit: () => undefined,
}

const unsatisfied: Visitor<AnyShape> = {
  enter: () => ({/* empty */}),
  visit: ({ kind, meta, dependencies }, { stack, scope }, ctx) => {
    const missing = new Set<symbol>()

    for (const id of dependencies.required) if (!scope.has(id)) missing.add(id)

    if (missing.size > 0) ctx.notify.notSatisfied({ kind, name: meta.name, stack, missing })
  },
  exit: () => undefined,
}

const unused: Visitor<{ mark: Map<symbol, Candidate> }> = {
  enter: () => ({ mark: new Map() }),
  visit: ({ kind, meta, writes, dependencies }, { stack, scope }, ctx) => {
    for (const id of dependencies.required) if (scope.has(id)) ctx.mark.delete(id)
    for (const id of dependencies.optional) if (scope.has(id)) ctx.mark.delete(id)

    if (kind === "wire") for (const id of writes) ctx.mark.set(id, { id, kind, name: meta.name, stack })
  },
  exit: (ctx) => {
    for (const context of ctx.mark.values()) ctx.notify.unused(context)
  },
}

type GuardRuntime = { root: ComposeNode.Any; analyzer: ComposeAnalyzer; notify: Notifier }

const guard = <T extends AnyShape>({ analyzer, notify, root }: GuardRuntime, visitor: Visitor<T>): void => {
  const ctx = { ...visitor.enter(), notify }

  traverse(root, { analyzer, visitor, ctx })

  return visitor.exit(ctx)
}

type TraversalRuntime<T extends AnyShape> = { analyzer: ComposeAnalyzer; visitor: Visitor<T>; ctx: VisitorState<T> }

const traverse = <T extends AnyShape>(node: ComposeNode.Any, runtime: TraversalRuntime<T>) => {
  const initial: TraversalState = { stack: [{ node }], scope: new Set() }

  const next = (state: TraversalState): Iterable<symbol> => {
    const { node: current } = state.stack.at(-1)!

    switch (current.type) {
      case "run": {
        const spec = runtime.analyzer.get(current.runnable)

        runtime.visitor.visit(spec, state, runtime.ctx)

        return spec.writes
      }

      case "con": {
        const wrote = new Set<symbol>()

        for (const [index, node] of current[Children$].entries())
          for (const id of next({ stack: [...state.stack, { node, index }], scope: state.scope })) wrote.add(id)

        return wrote
      }

      case "seq": {
        const wrote = new Set<symbol>(),
          local = new Set(state.scope)

        for (const [index, node] of current[Children$].entries())
          for (const id of next({ stack: [...state.stack, { node, index }], scope: local }))
            void (wrote.add(id), local.add(id))

        return wrote
      }
    }
  }

  return next(initial)
}

type NotifyContext = { kind: RunnableKind; name: string; stack: Stack }
type Candidate = NotifyContext & { id: symbol }

type Notifier = {
  duplicate: (context: NotifyContext) => void
  notSatisfied: (context: NotifyContext & { missing: Set<symbol> }) => void
  unused: (context: Candidate) => void
}

const createNotifier = (handler: GuardHandler): Notifier => ({
  duplicate: ({ kind, name, stack }) => {
    const message = `A duplicate ${KindMap[kind]} found with name ${KindMap[kind]}[${name}] in step ${stackToName(stack)}.`

    handler.error(message)
  },

  notSatisfied: ({ kind, name, stack, missing }) => {
    const list = Array.from(missing, (id) => id.description ?? UNKNOWN_NAME).join(", ")
    const message = `Unsatisfied dependencies found for ${KindMap[kind]} with name ${KindMap[kind]}[${name}] in step ${stackToName(stack)}: missing ${list}.`

    handler.error(message)
  },

  unused: ({ kind, name, stack, id }) => {
    const target = `${KindMap[kind]}[${name}] for ${id.description ?? UNKNOWN_NAME}`
    const message = `Unused ${KindMap[kind]} found with name ${target} in step ${stackToName(stack)}.`

    handler.warn(message)
  },
})

const stackToName = (stack: Stack): string =>
  stack
    .map(({ node, index }) => {
      const name = metaOf(node, "name")
      if (index !== undefined) return name ? `#${index + 1} (${name})` : `#${index + 1}`
      else return name ?? "root"
    })
    .join(" > ")

const metaOf = <const K extends keyof ReadonlyMeta>(node: ComposeNode.Any, key: K): ReadonlyMeta[K] =>
  "meta" in node && node.meta[key] ? node.meta[key] : undefined

const UNKNOWN_NAME = "<unknown>"
const KindMap = { task: "Task", wire: "Wire" } satisfies Record<RunnableKind, string>

export { createGuard, type GuardHandler }
