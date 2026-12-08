import { debug } from "@app-compose/coda"
import { compose, createTask, createWire, tag } from "@app-compose/core"

const userId = tag<number>("userId")

const fetchUser = createTask({
  meta: { name: "fetch-user" },
  run: { fn: () => ({ id: 1 }) },
})

const loadCart = createTask({
  meta: { name: "load-cart" },
  run: {
    fn: () => {
      throw new Error("cart service is down")
    },
  },
})

compose()
  .step(fetchUser)
  .step(createWire({ meta: { name: "wire-userId" }, source: fetchUser.result.id, target: userId }))
  // after fetchUser + wire
  .step(debug(fetchUser, userId))
  .step(loadCart)
  // after loadCart
  .step(debug(loadCart))
  .run()

console.warn("This sandbox flattens grouped logs.")
console.warn("In your DevTools console, debug() output is nested and collapsible.")
