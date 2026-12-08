// oxfmt-ignore
import {
createWire, compose, tag, createTask, optional
} from "@app-compose/core"

const title = tag<string>("title")

const alpha = createTask({
  meta: { name: "alpha" },
  run: { fn: () => ({ list: [0], title: "hello" }) },
})

const beta = createTask({
  meta: { name: "beta" },
  run: {
    context: { title: title.value },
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

const app = compose()
  .step(alpha)
  .step([
    compose()
      .step(createWire({ meta: { name: "wire-title" }, source: alpha.result.title, target: title }))
      .step(beta),
    gamma,
  ])

const graph = app.graph()

console.log(JSON.stringify(graph, null, 2))
