import { compose, createTask, tag, createWire, literal } from "@app-compose/core"

/** preset */

const apiUrl = tag<string>("api-url")

const auth = createTask({
  meta: { name: "auth" },
  run: {
    context: { url: apiUrl.value },
    fn: () => ({ id: 1 }),
  },
})

const fetchUser = createTask({
  meta: { name: "fetch-user" },
  run: {
    context: { id: auth.result.id },
    fn: (ctx) => {
      console.log(`User: id=${ctx.id}; name="John"`)
    },
  },
})

const fetchPermissions = createTask({
  meta: { name: "fetch-permissions" },
  run: {
    context: { id: auth.result.id },
    fn: () => {
      console.log(`Permissions fetched`)
    },
  },
})

// or as a function: (url: string) => compose()...
const authPreset = compose()
  .step(createWire({ meta: { name: "apiUrl" }, source: literal("https://api"), target: apiUrl }))
  .step(auth)
  .step([fetchUser, fetchPermissions])

/** composition */

const loadTranslations = createTask({
  meta: { name: "load-translations" },
  run: {
    fn: () => console.log(`Translations fetched`),
  },
})

const dashboard = createTask({
  meta: { name: "dashboard" },
  run: { fn: () => console.log("Dashboard ready") },
})

compose().step([loadTranslations, authPreset]).step(dashboard).run()
