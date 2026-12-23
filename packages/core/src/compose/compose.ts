import { type AppComposeError, InvalidComposableError } from "@error"
import { Execute$ } from "@runnable"
import { createAnalyzer } from "./analyzer"
import { type Builder, type Composable, type Composer, Node$ } from "./composer"
import { Children$, type ComposeNode, Link$, Observer$, type ReadonlyMeta } from "./definition"
import { graph } from "./graph"
import { createGuard } from "./guard"
import { run } from "./runner"

const EMPTY_META: ReadonlyMeta = Object.freeze({})

type InnerNode = ComposeNode.Seq | ComposeNode.Con

const container = (): Omit<InnerNode, "type"> => ({ meta: EMPTY_META, [Children$]: [], [Observer$]: [], [Link$]: [] })

const compose = (): Composer.Seq => seq({ ...container(), type: "seq" })
compose.concurrent = (): Composer.Con => con({ ...container(), type: "con" })

const seq = (node: ComposeNode.Seq): Composer.Seq => {
  const base = buildSeq(node)

  return {
    ...base,

    step: (arg) => {
      const child: ComposeNode.Any = Array.isArray(arg)
        ? { ...container(), type: "con", [Children$]: arg.map((entry) => toNode(entry, "step")) }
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
  else throw new InvalidComposableError(method)
}

// oxfmt-ignore
const raiseOnGuard = (error: AppComposeError): never => { throw error }

const builder =
  <N extends InnerNode, T>(build: (node: N) => T) =>
  (node: N): Builder<T> => ({
    [Node$]: node,

    meta: (meta) => build({ ...node, meta: Object.freeze({ ...node.meta, ...meta }) }),
    observe: (fn) => build({ ...node, [Observer$]: [...node[Observer$], fn] }),
    link: (wire) => build({ ...node, [Link$]: [...node[Link$], wire] }),

    run: () => {
      const guard = createGuard({ warn: (error) => console.warn(error.message), error: raiseOnGuard })
      const analyzer = createAnalyzer(node)

      return Promise.resolve()
        .then(() => guard(node, analyzer))
        .then(() => run(node, analyzer))
    },

    guard: () => {
      const guard = createGuard({ warn: raiseOnGuard, error: raiseOnGuard })
      const analyzer = createAnalyzer(node)

      return guard(node, analyzer)
    },

    graph: () => {
      const analyzer = createAnalyzer(node)

      return graph(node, analyzer)
    },
  })

const buildSeq = builder(seq)
const buildCon = builder(con)

export { compose }
