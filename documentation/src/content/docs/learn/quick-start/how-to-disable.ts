import { compose, createTask } from "@app-compose/core"

const loadFlags = createTask({
  meta: { name: "load-flags" },
  // 👇 Set summerSale to false to skip applyDiscount
  run: { fn: () => ({ summerSale: true }) },
})

const loadCart = createTask({
  meta: { name: "load-cart" },
  run: { fn: () => ({ subtotal: 100 }) },
})

const applyDiscount = createTask({
  meta: { name: "apply-discount" },
  run: {
    context: loadCart.result.subtotal,
    fn: (subtotal) => {
      const total = subtotal - subtotal * 0.1
      console.log(`[${applyDiscount.meta.name}] total → $${total.toFixed(2)}`)
      return total
    },
  },
  enabled: {
    context: loadFlags.result.summerSale,
    fn: (isActive) => {
      console.log(`[${applyDiscount.meta.name}] enabled → ${isActive}`)
      return isActive
    },
  },
})

// oxfmt-ignore
compose()
  .step([loadFlags, loadCart])
  .step(applyDiscount)
  .run()
