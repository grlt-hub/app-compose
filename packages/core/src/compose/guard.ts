import type { RunnableKind } from "@runnable"
import { BrokenLink$, type LinkTable } from "@computable"
import {
  AmbiguousSourceError,
  ContextCycleError,
  DuplicateRunnableError,
  InvalidContextError,
  UnsatisfiedDependencyError,
  UnusedLinkError,
  type AppComposeError,
} from "@error"
import type { ComposeAnalyzer, RunnableSpec } from "./analyzer"
import { Children$, type ComposeNode } from "./definition"

type Severity = "warn" | "error"
type GuardHandler = Record<Severity, (error: AppComposeError) => void>

const createGuard = (handler: GuardHandler) => {
  const report = createReporter(handler, [ambiguous, duplicate, unresolved, unsatisfied, unused])

  return (root: ComposeNode.Any, analyzer: ComposeAnalyzer): void =>
    report({ link: analyzer.link, app: [...traverse(root, analyzer)] })
}

const createReporter =
  (handler: GuardHandler, rules: readonly GuardRule[]) =>
  (runtime: GuardRuntime): void => {
    for (const { severity, check } of rules) for (const error of check(runtime)) handler[severity](error)
  }

type Stack = readonly { node: ComposeNode.Any; index?: number }[]
type Scope = readonly { output: ReadonlyMap<symbol, number>; until: number }[]

type TraverseEntry = { spec: RunnableSpec; stack: Stack; scope: Scope }

type GuardRuntime = { link: LinkTable; app: readonly TraverseEntry[] }
type GuardRule = { severity: Severity; check: (runtime: GuardRuntime) => Iterable<AppComposeError> }

const ambiguous: GuardRule = {
  severity: "error",

  *check({ link }) {
    for (const [ref, source] of link) if (source === BrokenLink$) yield new AmbiguousSourceError(ref)
  },
}

const duplicate: GuardRule = {
  severity: "error",

  *check({ app }) {
    const seen = new Set<symbol>()

    for (const { spec, stack } of app) {
      if (spec.provides.some((ref) => seen.has(ref))) yield new DuplicateRunnableError(stackToName(stack))

      for (const ref of spec.provides) seen.add(ref)
    }
  },
}

const unresolved: GuardRule = {
  severity: "error",

  *check({ app }) {
    for (const { spec, stack } of app)
      switch (spec.requires.type) {
        case "cyclic-dependency":
          yield new ContextCycleError(spec.requires.ref, contextToName(stack, spec.requires.path))
          break

        case "invalid-shape":
          yield new InvalidContextError(spec.requires.value, contextToName(stack, spec.requires.path))
          break
      }
  },
}

const unsatisfied: GuardRule = {
  severity: "error",

  *check({ app }) {
    const provided = new Set(app.flatMap(({ spec }) => spec.provides))

    for (const { spec, stack, scope } of app) {
      if (spec.requires.type !== "signature") continue

      const missing: symbol[] = []

      for (const ref of spec.requires.required) if (!canCompute(scope, ref)) missing.push(ref)
      for (const ref of spec.requires.optional) if (!canCompute(scope, ref) && provided.has(ref)) missing.push(ref)

      if (missing.length > 0) yield new UnsatisfiedDependencyError(missing, stackToName(stack))
    }
  },
}

const canCompute = (scope: Scope, ref: symbol): boolean =>
  scope.some(({ output, until }) => (output.get(ref) ?? until) < until)

const unused: GuardRule = {
  severity: "warn",

  *check({ link, app }) {
    const used = new Set<symbol>()

    for (const { spec } of app)
      if (spec.requires.type === "signature") for (const ref of spec.requires.refchain) used.add(ref)

    for (const [ref, source] of link)
      if (source === BrokenLink$ || used.has(ref)) continue
      else yield new UnusedLinkError(ref)
  },
}

const traverse = (root: ComposeNode.Any, { analyze }: ComposeAnalyzer): Iterable<TraverseEntry> => {
  function* visit(stack: Stack, scope: Scope): Generator<TraverseEntry, Iterable<symbol>, void> {
    const { node } = stack.at(-1)!

    switch (node.type) {
      case "run":
        const spec = analyze(node.runnable)

        return (yield { spec, stack, scope }, spec.provides)

      case "seq":
      case "con":
        const output = new Map<symbol, number>()

        for (const child of descend(stack, node)) {
          const local = node.type === "seq" ? [...scope, { output, until: output.size }] : scope

          for (const ref of yield* visit(child, local)) if (!output.has(ref)) output.set(ref, output.size)
        }

        return output.keys()
    }
  }

  return visit([{ node: root }], [])
}

const descend = (stack: Stack, node: ComposeNode.Seq | ComposeNode.Con): Stack[] =>
  node[Children$].map((child, index) => [...stack, { node: child, index }])

const contextToName = (stack: Stack, path: readonly symbol[]): string =>
  [stackToName(stack), ...path.map((ref) => ref.description)].join(" -> ")

const stackToName = (stack: Stack): string =>
  stack.map(({ node, index }) => (index === undefined ? nameOf(node) : `#${index + 1} ${nameOf(node)}`)).join(" > ")

const nameOf = (node: ComposeNode.Any): string =>
  node.type === "run" ? label(node.runnable.kind, node.runnable.meta.name) : label(node.type, node.meta.name)

const label = (kind: keyof typeof KindName, name?: string): string =>
  name ? `${KindName[kind]}[${name}]` : KindName[kind]

const KindName = { seq: "Seq", con: "Con", task: "Task" } satisfies Record<"seq" | "con" | RunnableKind, string>

export { createGuard, type GuardHandler }
