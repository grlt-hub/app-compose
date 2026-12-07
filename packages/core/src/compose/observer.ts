import { LIBRARY_NAME } from "@shared"
import { Observer$, type ComposeNode, type Scope } from "./definition"

type ComposePhase = "enter" | "exit"

// oxfmt-ignore
type ComposeEvent =
  | { type: "seq"; scope: Scope; phase: "enter"; node: ComposeNode.Seq }
  | { type: "seq"; scope: Scope; phase: "exit" ; node: ComposeNode.Seq }
  | { type: "con"; scope: Scope; phase: "enter"; node: ComposeNode.Con }
  | { type: "con"; scope: Scope; phase: "exit" ; node: ComposeNode.Con }
  | { type: "run"; scope: Scope; phase: "enter"; node: ComposeNode.Run }
  | { type: "run"; scope: Scope; phase: "exit" ; node: ComposeNode.Run }

type Observer = (stack: ComposeNode.Any[], phase: ComposePhase) => void
type ComposeObserver = (event: ComposeEvent, path: readonly ComposeNode.Any[]) => void

const toEvent = (node: ComposeNode.Any, scope: Scope, phase: ComposePhase): ComposeEvent =>
  /* node.type correctly discriminates node */
  ({ type: node.type, scope, phase, node }) as ComposeEvent

const notify = (observe: ComposeObserver, event: ComposeEvent, path: readonly ComposeNode.Any[]): void =>
  void Promise.resolve()
    .then(() => /* USERLAND */ observe(event, path))
    .catch((error) => console.error(LIBRARY_NAME, error))

const createObserver =
  (scope: Scope): Observer =>
  (stack, phase): void => {
    const path = [...stack].reverse()
    const event = toEvent(path.at(0)!, scope, phase)

    for (const [index, node] of path.entries()) {
      if (Observer$ in node) for (const observer of node[Observer$]) notify(observer, event, path.slice(0, index + 1))
    }
  }

export { createObserver, type ComposeEvent, type ComposeObserver, type Observer }
