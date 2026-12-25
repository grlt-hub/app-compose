import { compose, createTask, is, type ComposeObserver } from "@app-compose/core"

const auth = createTask({
  meta: { name: "auth" },
  run: {
    fn: () => {
      throw new Error("Authentication failed")
    },
  },
})

const onTaskFail: ComposeObserver = (event) => {
  if (event.type !== "run" || event.phase !== "exit") return

  const task = event.node.runnable
  if (!is.task(task) || event.scope.get(task.status) !== "fail") return

  console.error(task.meta.name, String(event.scope.get(task.error)))
}

const definition = compose().step(auth).observe(onTaskFail)

definition.run()
