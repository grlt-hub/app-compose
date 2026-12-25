import { compose, createTask, optional } from "@app-compose/core"

const user = createTask({
  meta: { name: "user" },
  run: { fn: () => ({ name: "John" }) },
})

const location = createTask({
  meta: { name: "location" },
  run: { fn: () => "Antarctica" },
})

const greeting = createTask({
  meta: { name: "greeting" },
  run: {
    context: { user: optional(user.result) }, // 👈
    fn: ({ user }) => console.log(`Hello, ${user?.name ?? "Guest"}`),
  },
})

const recommendations = createTask({
  meta: { name: "recommendations" },
  run: { fn: () => console.log("recommendations loaded") },
  enabled: {
    context: [
      optional(user.result), // 👈
      optional(location.result), // 👈
    ],
    fn: (values) => values.some((value) => value !== undefined),
  },
})

// Try commenting out .step(user), .step(location), or both.
// oxfmt-ignore
const definition = compose()
  .step(user)
  .step(greeting)
  .step(location)
  .step(recommendations)

definition.run()
