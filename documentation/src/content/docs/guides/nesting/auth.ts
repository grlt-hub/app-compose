import { compose, createTask, spot } from "@app-compose/core"

const apiUrl = spot<string>("apiUrl")
const page = spot<"dashboard" | "settings">("page")

const fetchUser = createTask({
  meta: { name: "fetch-user" },
  run: {
    context: apiUrl,
    fn: (url) => {
      console.log(`GET ${url}/me`)
      return { name: "Alex" }
    },
  },
})

const fetchPermissions = createTask({
  meta: { name: "fetch-permissions" },
  run: {
    context: { url: apiUrl, page },
    fn: ({ url, page }) => {
      console.log(`GET ${url}/me/permissions?page=${page}`)
      // 👇 Remove "edit"
      return page === "dashboard" ? ["view", "edit"] : ["view"]
    },
  },
})

const createSession = createTask({
  meta: { name: "create-session" },
  run: {
    context: {
      user: fetchUser.result,
      permissions: fetchPermissions.result,
    },
    fn: ({ user, permissions }) => ({
      user,
      can: (action: string) => permissions.includes(action),
    }),
  },
})

const preset = compose().step([fetchUser, fetchPermissions]).step(createSession)

const Auth = {
  task: createSession,
  preset,
  params: { apiUrl, page },
}

export { Auth }
