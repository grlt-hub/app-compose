import type { ComposeNode, ComposeObserver } from "@app-compose/core"
import { compose, createTask } from "@app-compose/core"

const starts = new WeakMap<ComposeNode.Any, number>()
const report: string[] = []

const measure: ComposeObserver = ({ node, phase }, path) => {
  const now = performance.now()
  if (phase === "enter") {
    starts.set(node, now)
    return
  }

  const { meta } = node.type === "run" ? node.runnable : node
  if (meta.name) {
    const ms = Math.round(now - starts.get(node)!)
    report.push(`${meta.name} → ${ms} ms`)
  }

  if (path.length === 1) {
    console.log(...report)
    report.length = 0
  }
}

// oxfmt-ignore
const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

// oxfmt-ignore
const task = ({ name, delay }: { name: string; delay: number }) =>
  createTask({ meta: { name }, run: { fn: () => sleep(delay) } })

// oxfmt-ignore
const session = compose()
  .meta({ name: "session" })
  .step(task({ name: "logIn", delay: 100 }))
  .step(task({ name: "fetchUser", delay: 200 }))

compose()
  .meta({ name: "dashboard" })
  // 👇 Change 500 to 100
  .step([session, task({ name: "loadTranslations", delay: 500 })])
  .observe(measure)
  .run()
