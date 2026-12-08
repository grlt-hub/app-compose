import { compose, createTask, createWire, shape, tag } from "@app-compose/core"

const userName = tag<string>("userName")

const user = createTask({
  meta: { name: "user" },
  run: {
    fn: () => ({ name: "John", role: "admin" }),
  },
})

const greeting = createTask({
  meta: { name: "greeting" },
  run: {
    context: {
      name: userName.value,
    },
    fn: ({ name }) => console.log(`Welcome back, ${name}`),
  },
})

const userNameWire = createWire({
  meta: { name: "userName" },
  source: user.result,
  map: (user) => user.name.toUpperCase(),
  target: userName,
})

// oxfmt-ignore
compose()
  .step(user)
  .step(userNameWire)
  .step(greeting)
  .run()
