import { compose, createTask } from "@app-compose/core"

const auth = createTask({
  meta: { name: "auth" },
  run: {
    fn: () => {
      // throw new Error("Authentication failed")
      return { id: 1 }
    },
  },
})

const dashboard = createTask({
  meta: { name: "dashboard" },
  run: {
    context: auth.result,
    fn: (user) => console.log(`#${user.id} dashboard is ready`),
  },
})

const fallback = createTask({
  meta: { name: "fallback" },
  run: { fn: () => console.log("fallback shown") },
  enabled: {
    context: dashboard.status,
    fn: (status) => status !== "done",
  },
})

const definition = compose().step(auth).step(dashboard).step(fallback)

definition.run()
