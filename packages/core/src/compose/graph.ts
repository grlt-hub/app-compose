import type { RunnableKind, RunnableMeta } from "@runnable"
import { unique } from "@shared"
import type { ComposeAnalyzer } from "./analyzer"
import type { SpotAnalysis } from "./resolver"
import { Children$, type ComposeNode, type ReadonlyMeta } from "./definition"

type EntryID = number

type GraphDependency = EntryID | GraphDependencyMarker
type GraphDependencySet = { required: GraphDependency[]; optional: GraphDependency[] }
type GraphDependencyMarker = "unmet-dependency" | "ambiguous-source" | "cyclic-dependency" | "invalid-shape"

type GraphNode =
  | { type: "con"; meta: ReadonlyMeta; children: GraphNode[] }
  | { type: "seq"; meta: ReadonlyMeta; children: GraphNode[] }
  | { type: "run"; meta: Readonly<RunnableMeta>; kind: RunnableKind; id: EntryID; dependencies: GraphDependencySet }

type ProducerTable = Map<symbol, EntryID>
type Scope = readonly ProducerTable[]

const graph = (root: ComposeNode.Any, { analyze }: ComposeAnalyzer): GraphNode => {
  const outputOf = (node: ComposeNode.Any): readonly symbol[] =>
    node.type === "run" ? analyze(node.runnable).provides : node[Children$].flatMap(outputOf)

  let entryID = 0

  const output = new Set(outputOf(root))
  const spotToDependencySet = createDependencyTracker(output)

  const visit = (current: ComposeNode.Any, scope: Scope, into: ProducerTable): GraphNode => {
    switch (current.type) {
      case "run":
        const { kind, meta } = current.runnable
        const { requires, provides } = analyze(current.runnable)

        const id = entryID++
        const dependencies = spotToDependencySet(requires, scope)

        for (const ref of provides) into.set(ref, id)

        return { type: "run", kind, meta, id, dependencies }

      case "seq":
      case "con":
        const producer: ProducerTable = new Map()
        const local = current.type === "seq" ? [...scope, producer] : scope

        const children = current[Children$].map((child) => visit(child, local, producer))

        for (const [ref, id] of producer) into.set(ref, id)

        return { type: current.type, meta: current.meta, children }
    }
  }

  return visit(root, [], new Map())
}

const createDependencyTracker =
  (provided: ReadonlySet<symbol>) =>
  (requires: SpotAnalysis, scope: Scope): GraphDependencySet => {
    if (requires.type !== "signature") return { required: [requires.type], optional: [] }

    const locate = (ref: symbol): GraphDependency =>
      scope.find((producer) => producer.has(ref))?.get(ref) ?? "unmet-dependency"

    const required = [...requires.required].map(locate)
    const optional = [...requires.optional].filter((ref) => provided.has(ref)).map(locate)

    return { required: unique(required), optional: unique(optional) }
  }

export { graph, type GraphNode }
