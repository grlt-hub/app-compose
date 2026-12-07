import { Execute$ } from "@runnable"
import { LIBRARY_NAME } from "@shared"
import { Node$, type Builder, type Composable, type Composer } from "./composer"
import { Children$, Observer$, type ComposeNode, type ReadonlyMeta } from "./definition"
import { graph } from "./graph"
import { createGuard, type GuardHandler } from "./guard"
import { run } from "./runner"

type Container = ComposeNode.Seq | ComposeNode.Con

const EMPTY_META: ReadonlyMeta = Object.freeze({})

const compose = (): Composer.Seq => seq({ type: "seq", meta: EMPTY_META, [Children$]: [], [Observer$]: [] })
compose.concurrent = (): Composer.Con => con({ type: "con", meta: EMPTY_META, [Children$]: [], [Observer$]: [] })

const seq = (node: ComposeNode.Seq): Composer.Seq => {
  const base = buildSeq(node)

  return {
    ...base,

    step: (arg) => {
      const child: ComposeNode.Any = Array.isArray(arg)
        ? { type: "con", meta: EMPTY_META, [Children$]: arg.map((entry) => toNode(entry, "step")), [Observer$]: [] }
        : toNode(arg, "step")

      return seq({ ...node, [Children$]: [...node[Children$], child] })
    },
  }
}

const con = (node: ComposeNode.Con): Composer.Con => {
  const base = buildCon(node)
  return {
    ...base,

    branch: (arg) => {
      const child = toNode(arg, "branch")

      return con({ ...node, [Children$]: [...node[Children$], child] })
    },
  }
}

const toNode = (arg: Composable, method: "step" | "branch"): ComposeNode.Any => {
  if (Node$ in arg /* already a node */) return arg[Node$]
  else if (Execute$ in arg /* executable node */) return { type: "run", runnable: arg }
  else throw new Error(`${LIBRARY_NAME} Invalid argument passed to ${method}.`)
}

const raiseOnGuard = (message: string): never => {
  throw new Error(message)
}

const builder =
  <N extends Container, T>(build: (node: N) => T) =>
  (node: N): Builder<T> => ({
    [Node$]: node,

    meta: (meta) => build({ ...node, meta: Object.freeze({ ...node.meta, ...meta }) }),
    observe: (fn) => build({ ...node, [Observer$]: [...node[Observer$], fn] }),

    run: () => {
      const handler: GuardHandler = { warn: (message) => console.warn(LIBRARY_NAME, message), error: raiseOnGuard }
      const guard = createGuard({ handler })

      return Promise.resolve()
        .then(() => guard(node))
        .then(() => run(node))
    },

    guard: () => {
      const handler: GuardHandler = { warn: raiseOnGuard, error: raiseOnGuard }
      const guard = createGuard({ handler })

      return guard(node)
    },

    graph: () => graph(node),
  })

const buildSeq = builder(seq)
const buildCon = builder(con)

export { compose }
