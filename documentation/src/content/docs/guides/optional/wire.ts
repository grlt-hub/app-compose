import { compose, createTask, createWire, optional, tag } from "@app-compose/core"

const userName = tag<string | undefined>("userName")

const user = createTask({
  meta: { name: "user" },
  run: {
    fn: () => ({ name: "John" }),
  },
})

const greeting = createTask({
  meta: { name: "greeting" },
  run: {
    context: {
      name: userName.value,
    },
    fn: ({ name }) => {
      console.log(`Welcome back, ${name ?? "<unknown-user>"}`)
    },
  },
})

const userNameWire = createWire({
  meta: { name: "userName" },
  source: optional(user.result.name), // 👈
  target: userName,
})

// oxfmt-ignore
compose()
  // 👇 comment — greeting → "<unknown-user>"
  .step(user)
  .step(userNameWire)
  .step(greeting)
  .run()
