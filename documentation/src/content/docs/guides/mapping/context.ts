import { compose, createTask, shape } from "@app-compose/core"

const user = createTask({
  meta: { name: "user" },
  run: { fn: () => ({ name: "John", role: "admin" }) },
})

const greeting = createTask({
  meta: { name: "greeting" },
  run: {
    context: shape(user.result.name, (name) => name.toUpperCase()),
    fn: (name) => console.log(`Welcome back, ${name}`),
  },
})

const adminPanel = createTask({
  meta: { name: "admin-panel" },
  run: { fn: () => console.log("Admin panel ready") },
  enabled: {
    context: shape(user.result.role, (role) => role === "admin"),
    fn: Boolean,
  },
})

const definition = compose().step(user).step([greeting, adminPanel])

definition.run()
