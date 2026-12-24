import { every, some, not, when, debug, defaultTo, optionalOr } from "@app-compose/coda"
import { wire, compose, spot, createTask, literal, optional, shape } from "@app-compose/core"

const whoToGreet = spot<string>("whoToGreet")

const greeting = createTask({
  meta: { name: "greeting" },
  run: {
    context: whoToGreet,
    fn: (name) => console.log(`Hello, ${name}!`),
  },
})

const user = createTask({
  meta: { name: "user" },
  run: { fn: () => ({ name: "World" }) },
})

const wiring = wire({ source: user.result.name, target: whoToGreet })

const definition = compose().meta({ name: "greeter" }).step(user).step(greeting).link(wiring)

await definition.run()
