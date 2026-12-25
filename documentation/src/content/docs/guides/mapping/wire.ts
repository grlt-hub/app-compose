import { compose, createTask, shape, spot, wire } from "@app-compose/core"

const userName = spot<string>("userName")

const user = createTask({
  meta: { name: "user" },
  run: { fn: () => ({ name: "John" }) },
})

const greeting = createTask({
  meta: { name: "greeting" },
  run: {
    context: userName,
    fn: (name) => console.log(`Welcome back, ${name}`),
  },
})

const wiring = wire({
  source: shape(user.result.name, (name) => name.toUpperCase()),
  target: userName,
})

const definition = compose().step(user).step(greeting).link(wiring)

definition.run()
