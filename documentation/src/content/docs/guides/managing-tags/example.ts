// oxfmt-ignore
import {
compose, createTask, createWire, tag, literal
} from "@app-compose/core"

const userTag = tag<User>("user")

const dashboardTag = tag<{ widgets: Widget[] }>("dashboard")
const dashboard = createTask({
  meta: { name: "dashboard" },
  run: {
    context: {
      user: userTag.value,
      widgets: dashboardTag.value.widgets,
    },
    fn: console.log,
  },
})

const profileTag = tag<{ settings: Setting[] }>("profile")
const profile = createTask({
  meta: { name: "profile" },
  run: {
    context: {
      user: userTag.value,
      settings: profileTag.value.settings,
    },
    fn: console.log,
  },
})

compose()
  .step([
    createWire({ meta: { name: "user" }, source: literal(1), target: userTag }),
    createWire({ meta: { name: "dashboard" }, source: { widgets: literal([]) }, target: dashboardTag }),
    createWire({ meta: { name: "profile" }, source: { settings: literal([]) }, target: profileTag }),
  ])
  .step([dashboard, profile])
  .run()

type User = unknown
type Widget = unknown
type Setting = unknown
