import { compose, createTask } from "@app-compose/core"

// 👇 Change 500 to 200 to load the flags
const responseStatus = 500

const loadFlags = createTask({
  meta: { name: "load-flags" },
  run: {
    fn: () => {
      if (responseStatus >= 400) throw new Error("Flags unavailable")
      return { summerSale: true }
    },
  },
  // 👇 Uncomment to skip loadFlags
  // enabled: { fn: () => false },
})

const loadCart = createTask({
  meta: { name: "load-cart" },
  run: { fn: () => ({ subtotal: 100, items: ["hat", "scarf"] }) },
})

const applyDiscount = createTask({
  meta: { name: "apply-discount" },
  run: {
    context: loadCart.result.subtotal,
    fn: (subtotal) => subtotal - subtotal * 0.1,
  },
  enabled: {
    context: loadFlags.result.summerSale,
    fn: (isActive) => {
      console.log(`[${applyDiscount.meta.name}] enabled → ${isActive}`)
      return isActive
    },
  },
})

const countItems = createTask({
  meta: { name: "count-items" },
  run: {
    context: loadCart.result.items,
    fn: (items) => items.length,
  },
})

// oxfmt-ignore
const app = compose()
  .step([loadFlags, loadCart])
  .step(applyDiscount)
  .step(countItems)

app.run().then((scope) => {
  const tasks = [loadFlags, loadCart, applyDiscount, countItems]
  for (const task of tasks) {
    console.log(`${task.meta.name} → ${scope.get(task.status)}`)
  }
})
