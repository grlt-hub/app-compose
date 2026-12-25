import { debug } from "@app-compose/coda"
import { compose, createTask, spot, wire } from "@app-compose/core"

const userId = spot<number>("userId")

const fetchUser = createTask({
  meta: { name: "fetch-user" },
  run: { fn: () => ({ id: 1 }) },
  // enabled: { fn: () => false },
})

const loadCart = createTask({
  meta: { name: "load-cart" },
  run: {
    context: userId,
    fn: () => {
      throw new Error("cart service is down")
    },
  },
})

const wiring = wire({ source: fetchUser.result.id, target: userId })

const definition = compose()
  .step(fetchUser)
  .step(debug(fetchUser, userId))
  .step(loadCart)
  .step(debug(loadCart))
  .link(wiring)

definition.run()
