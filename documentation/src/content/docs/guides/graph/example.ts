import { compose, createTask, optional, spot, wire } from "@app-compose/core"

const title = spot<string>("title")

const alpha = createTask({
  meta: { name: "alpha" },
  run: { fn: () => ({ list: [0], title: "hello" }) },
})

const beta = createTask({
  meta: { name: "beta" },
  run: {
    context: { title },
    fn: console.log,
  },
})

const gamma = createTask({
  meta: { name: "gamma" },
  run: {
    context: { list: optional(alpha.result.list) },
    fn: console.log,
  },
})

const wiring = wire({ source: alpha.result.title, target: title })

// oxfmt-ignore
const definition = compose()
  .step(alpha)
  .step([beta, gamma])
  .link(wiring)

console.log(JSON.stringify(definition.graph(), null, 2))
