import { createComputer, type Computer } from "@computable"
import { Context$, Dispatch$, Execute$, type RunnableInternal } from "@runnable"
import { Children$, type ComposeNode, type Registry, type Scope } from "./definition"
import { createObserver, type Dispatch } from "./observer"
import { createScope } from "./scope"

type Context = { computer: Computer; registry: Registry; dispatch: Dispatch }

const execute = (run: Context, runnable: RunnableInternal): Promise<void> =>
  Promise.resolve()
    .then(() => {
      const ctx = run.computer.compute(runnable[Context$])
      return runnable[Execute$](ctx)
    })
    .then((res) => {
      for (const key of Object.getOwnPropertySymbols(runnable[Dispatch$]))
        run.registry.set(key, runnable[Dispatch$][key]!(res))
    })

const traverse = async (ctx: Context, stack: ComposeNode.Any[]) => {
  const current = stack.at(-1)!

  ctx.dispatch(stack, "enter")

  switch (current.type) {
    case "seq":
      for (const child of current[Children$]) await traverse(ctx, [...stack, child])
      break

    case "con":
      const children = current[Children$].map((child) => traverse(ctx, [...stack, child]))
      await Promise.all(children)
      break

    case "run":
      await execute(ctx, current.runnable as unknown as RunnableInternal) // safety: Execute$
      break
  }

  ctx.dispatch(stack, "exit")
}

const run = async (node: ComposeNode.Any): Promise<Scope> => {
  const registry: Registry = new Map()

  const computer = createComputer(registry)
  const scope = createScope(computer)
  const dispatch = createObserver(scope)

  const ctx: Context = { computer, registry, dispatch }

  await traverse(ctx, [node])

  return scope
}

export { run }
