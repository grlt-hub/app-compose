import { compose, createTask, spot, wire } from "@app-compose/core"

const logIn = createTask({
  meta: { name: "log-in" },
  // 👇 Change userId to 2 to load a different profile
  run: { fn: () => ({ userId: 1 }) },
})

const userId = spot<number>("userId")

type User = { name: string; address: { city: string } }

const fetchUser = createTask({
  meta: { name: "fetch-user" },
  run: {
    context: userId,
    fn: async (id) => {
      const url = `https://jsonplaceholder.typicode.com/users/${id}`
      const response = await fetch(url)
      const user: User = await response.json()
      console.log(`Welcome, ${user.name}!`)
      return user
    },
  },
})

const accountWire = wire({ source: logIn.result.userId, target: userId })

// oxfmt-ignore
const app = compose()
  .step(logIn)
  .step(fetchUser)
  .link(accountWire)

app.run()
