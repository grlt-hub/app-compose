import type { Wire } from "@computable"
import type { Runnable } from "@runnable"
import type { ComposeNode, ReadonlyMeta, Scope } from "./definition"
import type { GraphNode } from "./graph"
import type { ComposeObserver } from "./observer"

const Node$ = Symbol("$node")

type Composable = Composer | Runnable

/**
 * A static description of application contents and their execution order.
 */
type Composer = Builder<Composer>

namespace Composer {
  export type Seq = Builder<Seq> & {
    /** Chain a sequential step, entries in an array run concurrently. */
    step: (child: Composable | Composable[]) => Seq
  }

  export type Con = Builder<Con> & {
    /** Set up a branch that runs concurrently with its siblings. */
    branch: (child: Composable) => Con
  }
}

interface Builder<T> {
  /**
   * @private
   * @internal
   */
  [Node$]: ComposeNode.Seq | ComposeNode.Con

  /**
   * Execute the application.
   */
  run: () => Promise<Scope>

  /**
   * Strictly check the app's configuration without running it.
   */
  guard: () => void
  /**
   * Generate a plain-data tree of the app's configuration as a graph of
   * steps and their data dependencies.
   *
   * @returns A tree representing this app's data flow and execution order
   */
  graph: () => GraphNode

  /**
   * Attach extra metadata to this {@linkcode Composer}.
   *
   * @returns A new {@link Composer} with the metadata extended
   */
  meta: (meta: ReadonlyMeta) => T
  /**
   * Register an observer for lifecycle events of this
   * and every nested {@linkcode Composer}.
   *
   * @returns A new {@link Composer} with the observer attached
   */
  observe: (observer: ComposeObserver) => T

  /**
   * Apply a {@linkcode Wire}-defined resolution policy to this
   * {@linkcode Composer} and every application using it.
   *
   * @returns A new {@link Composer} with data wiring policy applied
   */
  link: (wire: Wire) => T
}

export { Node$, type Builder, type Composable, type Composer }
