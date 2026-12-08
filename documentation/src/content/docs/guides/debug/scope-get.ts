import { compose, createTask, createWire, tag } from "@app-compose/core"

const userId = tag<number>("userId")

const fetchUser = createTask({
  meta: { name: "fetch-user" },
  run: { fn: () => ({ id: 1 }) },
})

const loadCart = createTask({
  meta: { name: "load-cart" },
  run: {
    context: userId.value,
    fn: () => {
      throw new Error("cart service is down")
    },
  },
})

;(async () => {
  const scope = await compose()
    .step(fetchUser)
    .step(createWire({ meta: { name: "wire-userId" }, source: fetchUser.result.id, target: userId }))
    .step(loadCart)
    .run()

  console.log(`[fetchUser.status]: ${scope.get(fetchUser.status)}`)
  console.log(`[fetchUser.result]: ${JSON.stringify(scope.get(fetchUser.result))}`)
  console.log(`[userId]: ${scope.get(userId.value)}`)
  console.log(`[loadCart.status]: ${scope.get(loadCart.status)}`)
  console.log(`[loadCart.error]: ${scope.get(loadCart.error)}`)
})()
