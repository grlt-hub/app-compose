import { Execute$, type Runnable } from "@runnable"
import { LIBRARY_NAME } from "@shared"
import type { ComposeObserver } from "./observer"
import { Children$, Observer$, type ComposeNode, type ReadonlyMeta, type Scope } from "./definition"
import { graph, type GraphNode } from "./graph"
import { createGuard, type GuardHandler } from "./guard"
import { run } from "./runner"

const Node$ = Symbol("$node")

const EMPTY_META: ReadonlyMeta = Object.freeze({})

type Composable = Composer | Runnable

/**
 * A static description of application contents and their execution order.
 */
type Composer = {
  /**
   * @private
   * @internal
   */
  [Node$]: ComposeNode.Seq | ComposeNode.Con

  run: () => Promise<Scope>

  /**
   * Strictly check the app's configuration without running it.
   */
  guard: () => void
  /**
   * Generate a plain-data tree of the app's configuration as graph of
   * steps and their data dependencies.
   */
  graph: () => GraphNode

  /**
   * Attach extra metadata.
   */
  meta: (meta: ReadonlyMeta) => Composer
  /**
   * Register an observer for lifecycle events of this and every nested {@linkcode Composer}.
   */
  observe: (observer: ComposeObserver) => Composer

  /**
   * Chain a step of work into this {@linkcode Composer}.
   *
   * Sequence of {@linkcode Composable}s run one after another, and
   * entries in array run concurrently.
   */
  step: (compose: Composable | Composable[]) => Composer
}

const toNode = (arg: Composable): ComposeNode.Any => {
  if (Node$ in arg /* already a node */) return arg[Node$]
  else if (Execute$ in arg /* executable node */) return { type: "run", runnable: arg }
  else throw new Error(`${LIBRARY_NAME} Invalid argument passed to step.`)
}

const raiseOnGuard = (message: string): never => {
  throw new Error(message)
}

const builder = (node: ComposeNode.Seq | ComposeNode.Con): Composer => {
  return {
    [Node$]: node,

    meta: (meta) => builder({ ...node, meta: { ...node.meta, ...meta } }),
    observe: (fn) => builder({ ...node, [Observer$]: [...node[Observer$], fn] }),

    step: (arg) => {
      const child: ComposeNode.Any = Array.isArray(arg)
        ? { type: "con", meta: EMPTY_META, [Children$]: arg.map(toNode), [Observer$]: [] }
        : toNode(arg)

      return builder({ ...node, [Children$]: [...node[Children$], child] })
    },

    run: () => {
      const handler: GuardHandler = { warn: (message) => console.warn(LIBRARY_NAME, message), error: raiseOnGuard }
      const guard = createGuard({ handler })

      return (guard(node), run(node))
    },

    guard: () => {
      const handler: GuardHandler = { warn: raiseOnGuard, error: raiseOnGuard }
      const guard = createGuard({ handler })

      return guard(node)
    },

    graph: () => graph(node),
  }
}

const compose = (): Composer => builder({ type: "seq", meta: EMPTY_META, [Children$]: [], [Observer$]: [] })
compose.concurrent = (): Composer => builder({ type: "con", meta: EMPTY_META, [Children$]: [], [Observer$]: [] })

export { compose, Node$, type Composable, type Composer }
