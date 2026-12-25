import { compose, createTask, spot, wire } from "@app-compose/core"

const userId = spot<number>("userId")

const fetchUser = createTask({
  meta: { name: "fetch-user" },
  run: { fn: () => ({ id: 1 }) },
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

const definition = compose().step(fetchUser).step(loadCart).link(wiring)

definition.run().then((scope) => {
  console.log("fetchUser.status", scope.get(fetchUser.status))
  console.log("fetchUser.result", scope.get(fetchUser.result))
  console.log("userId", scope.get(userId))
  console.log("loadCart.status", scope.get(loadCart.status))
  console.log("loadCart.result", scope.get(loadCart.result))
  console.log("loadCart.error", String(scope.get(loadCart.error)))
})
