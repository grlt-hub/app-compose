import { type TaskResult, createTask } from "@app-compose/core"

const alpha = createTask({
  meta: { name: "alpha" },
  run: { fn: () => ({ value: "hello" }) },
})

type AlphaResult = TaskResult<typeof alpha> // => { value: string }
