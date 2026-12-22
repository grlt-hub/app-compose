import { createComputer, type Computer, type Registry } from "@computable"
import { Context$, Dispatch$, Execute$, type RunnableInternal } from "@runnable"
import type { ComposeAnalyzer } from "./analyzer"
import { Children$, type ComposeNode, type Scope } from "./definition"
import { createObserver, type Observer } from "./observer"
import { createScope } from "./scope"

type Runtime = { computer: Computer; registry: Registry; observe: Observer }

const execute = (runtime: Runtime, runnable: RunnableInternal): Promise<void> =>
  Promise.resolve()
    .then(() => {
      const ctx = runtime.computer.compute(runnable[Context$])
      return runnable[Execute$](ctx)
    })
    .then((res) => {
      for (const key of Object.getOwnPropertySymbols(runnable[Dispatch$]))
        runtime.registry.set(key, runnable[Dispatch$][key]!(res))
    })

const traverse = async (runtime: Runtime, stack: ComposeNode.Any[]) => {
  const current = stack.at(-1)!

  runtime.observe(stack, "enter")

  switch (current.type) {
    case "seq":
      for (const child of current[Children$]) await traverse(runtime, [...stack, child])
      break

    case "con":
      const children = current[Children$].map((child) => traverse(runtime, [...stack, child]))
      await Promise.all(children)
      break

    case "run":
      await execute(runtime, current.runnable as unknown as RunnableInternal) // safety: Execute$
      break
  }

  runtime.observe(stack, "exit")
}

const run = async (node: ComposeNode.Any, { link }: ComposeAnalyzer): Promise<Scope> => {
  const registry: Registry = new Map()

  const computer = createComputer({ link, registry })
  const scope = createScope(computer)
  const observe = createObserver(scope)

  const runtime: Runtime = { computer, registry, observe }

  await traverse(runtime, [node])

  return scope
}

export { run }
