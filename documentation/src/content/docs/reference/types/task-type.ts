import { type Task, createTask } from "@app-compose/core"

const alpha = createTask({
  meta: { name: "alpha" },
  run: { fn: () => ({ value: "hello" }) },
})

const ref: Task<{ value: string }> = alpha
