import { compose, createTask } from "@app-compose/core"

const auth = createTask({
  meta: { name: "auth" },
  run: {
    fn: () => {
      console.log("auth ran")
      return { id: 1 }
    },
  },
})

compose()
  .meta({
    name: "auth-page",
    hooks: {
      onComplete: (event) => {
        console.log(`${event.meta?.name} completed`)
      },
    },
  })
  .step(auth)
  .run()
