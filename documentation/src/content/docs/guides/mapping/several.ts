import { compose, createTask, shape } from "@app-compose/core"

const firstName = createTask({
  meta: { name: "first-name" },
  run: { fn: () => "John" },
})

const lastName = createTask({
  meta: { name: "last-name" },
  run: { fn: () => "Doe" },
})

// oxfmt-ignore
const fullName = shape(
  { first: firstName.result, last: lastName.result },
  (name) => `${name.first} ${name.last}`,
)

// With an array
// const fullName = shape(
//   [firstName.result, lastName.result],
//   ([first, last]) => `${first} ${last}`,
// )

const greeting = createTask({
  meta: { name: "greeting" },
  run: {
    context: fullName,
    fn: (name) => console.log(`Welcome back, ${name}`),
  },
})

const definition = compose().step([firstName, lastName]).step(greeting)

definition.run()
