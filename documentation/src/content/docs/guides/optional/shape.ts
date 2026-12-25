import { compose, createTask, optional, shape, spot, wire } from "@app-compose/core"

const userName = spot<string>("userName")

const user = createTask({
  meta: { name: "user" },
  run: { fn: () => ({ name: "John" }) },
})

const greeting = createTask({
  meta: { name: "greeting" },
  run: {
    context: userName,
    fn: (name) => console.log(`Hello, ${name}`),
  },
})

const wiring = wire({
  source: shape(optional(user.result.name), (name) => name ?? "Guest"), // 👈
  target: userName,
})

// Comment out .step(user) to see "Hello, Guest".
// oxfmt-ignore
const definition = compose()
  .step(user)
  .step(greeting)
  .link(wiring)

definition.run()
