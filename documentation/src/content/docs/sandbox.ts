import { every, some, not, when, debug, defaultTo, optionalOr } from "@app-compose/coda"
import { createWire, compose, tag, createTask, literal, optional, shape } from "@app-compose/core"

const whoToGreet = tag<string>("whoToGreet")

const greeting = createTask({
  meta: { name: "greeting" },
  run: {
    // greeting reads from it
    context: whoToGreet.value,
    fn: (name) => console.log(`Hello, ${name}!`),
  },
})

const user = createTask({
  meta: { name: "user" },
  run: { fn: () => ({ name: "World" }) },
})

compose()
  .step(user)
  .step(createWire({ meta: { name: "whoToGreet" }, source: user.result.name, target: whoToGreet }))
  .step(greeting)
  .run()
