import { compose, createTask, createWire, tag } from "@app-compose/core"

const userId = tag<number>("userId")

const logIn = createTask({
  meta: { name: "log-in" },
  run: {
    fn: () => {
      // 👇 uncomment to make logIn fail
      // throw new Error("oops")
      return { userId: 1 }
    },
  },
  // 👇 or uncomment to skip logIn instead
  // enabled: { fn: () => false },
})

// reads through a Tag
const fetchUser = createTask({
  meta: { name: "fetch-user" },
  run: {
    context: userId.value,
    fn: () => {},
  },
})

// reads directly
const loadCart = createTask({
  meta: { name: "load-cart" },
  run: {
    context: logIn.result.userId,
    fn: () => {},
  },
})

// independent — runs no matter what
const sendAnalytics = createTask({
  meta: { name: "send-analytics" },
  run: { fn: () => {} },
})

// 👇 prints every task's status
const debug = createTask({
  meta: { name: "debug" },
  run: {
    context: {
      [logIn.meta.name]: logIn.status,
      [fetchUser.meta.name]: fetchUser.status,
      [loadCart.meta.name]: loadCart.status,
      [sendAnalytics.meta.name]: sendAnalytics.status,
    },
    fn: (ctx) => {
      Object.entries(ctx).forEach(([name, status]) => {
        console.log(`${name} status: ${status}`)
      })
    },
  },
})

compose()
  .step(logIn)
  .step(createWire({ meta: { name: "userId" }, source: logIn.result.userId, target: userId }))
  .step([fetchUser, loadCart, sendAnalytics])
  .step(debug)
  .run()
