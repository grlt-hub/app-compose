import { compose, createTask, literal, wire } from "@app-compose/core"
import { Auth } from "./auth"

const getApiUrl = createTask({
  meta: { name: "get-api-url" },
  run: {
    // 👇 Try "/v2" instead of "/api"
    fn: () => "/api",
  },
})

const loadTranslations = createTask({
  meta: { name: "load-translations" },
  run: { fn: () => console.log("Translations loaded") },
})

const dashboard = createTask({
  meta: { name: "dashboard" },
  run: {
    context: Auth.task.result,
    fn: ({ user, can }) => {
      console.log(`Welcome, ${user.name}!`)
      console.log(can("edit") ? "Editing enabled" : "View only")
    },
  },
})

const authConfig = wire({
  source: {
    apiUrl: getApiUrl.result,
    // 👇 Try "settings", then "profile"
    page: literal("dashboard"),
  },
  target: Auth.params,
})

// oxfmt-ignore
compose()
  .step(getApiUrl)
  .step([loadTranslations, Auth.preset])
  .step(dashboard)
  .link(authConfig)
  .run()
