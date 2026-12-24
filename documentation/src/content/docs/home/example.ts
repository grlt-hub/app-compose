// oxfmt-ignore
import { createTask, wire, compose, spot } from "@app-compose/core"

// where the name to greet will live
const whoToGreet = spot<string>("whoToGreet")

const greeting = createTask({
  meta: { name: "greeting" },
  run: {
    // greeting task reads from it
    context: whoToGreet,
    fn: (name) => console.log(`Hello, ${name}!`),
  },
})

const user = createTask({
  meta: { name: "user" },
  run: { fn: () => ({ name: "World" }) },
})

// filled by the user task
const wiring = wire({ source: user.result.name, target: whoToGreet })

const definition = compose().step(user).step(greeting).link(wiring)

definition.run()
