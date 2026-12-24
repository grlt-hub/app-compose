import { compose, createTask, optional, spot, wire } from "@app-compose/core"

const userName = spot<string | undefined>("userName")

const user = createTask({
  meta: { name: "user" },
  run: { fn: () => ({ name: "John" }) },
})

const greeting = createTask({
  meta: { name: "greeting" },
  run: {
    context: userName,
    fn: (name) => console.log(`Hello, ${name ?? "Guest"}`),
  },
})

const wiring = wire({
  source: optional(user.result.name), // 👈
  target: userName,
})

// Comment out .step(user) to see "Hello, Guest".
// oxfmt-ignore
const definition = compose()
  .step(user)
  .step(greeting)
  .link(wiring)

definition.run()
