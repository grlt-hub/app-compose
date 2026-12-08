// oxfmt-ignore
import { createTask, createWire, compose, tag } from "@app-compose/core"

// where the name to greet will live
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
  // filled by the user task
  .step(createWire({ meta: { name: "whoToGreet" }, source: user.result.name, target: whoToGreet }))
  .step(greeting)
  .run()
