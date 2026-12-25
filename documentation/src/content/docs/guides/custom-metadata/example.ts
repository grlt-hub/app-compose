import { compose, createTask } from "@app-compose/core"

const loadSession = createTask({
  meta: {
    name: "loadSession",
    // 👇 Try "error", then "warn"
    logger: { severity: "fatal" },
  },
  run: { fn: () => localStorage.getItem("session") },
})

const app = compose()
  // 👇 Try "security"
  .meta({ logChannel: "auth" })
  .step(loadSession)

console.log(loadSession.meta.logger)
console.log(app.graph().meta)
