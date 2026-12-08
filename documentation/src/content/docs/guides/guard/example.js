import { createWire, literal, compose, tag, createTask } from "@app-compose/core"

const apiUrl = tag("apiUrl")

const auth = createTask({
  meta: { name: "auth" },
  run: {
    context: { url: apiUrl.value },
    fn: ({ url }) => ({ token: "secret", url }),
  },
})

const dashboard = createTask({
  meta: { name: "dashboard" },
  run: {
    context: { token: auth.result.token },
    fn: ({ token }) => console.log(`token=${token}`),
  },
})

const orphanTag = tag("orphan")

const app = compose()
  // 👇 comment out — apiUrl never gets wired
  .step(createWire({ meta: { name: "apiUrl" }, source: literal("<url>"), target: apiUrl }))

  // 👇 uncomment — apiUrl wired twice
  // .step(createWire({ meta: { name: "apiUrl" }, source: literal("<other-url>"), target: apiUrl }))

  .step(auth)

  // 👇 uncomment — auth registered twice
  // .step(auth)

  // 👇 uncomment — orphan Wire (nothing reads it)
  // .step(createWire({ meta: { name: "orphan" }, source: literal(null), target: orphanTag }))

  .step(dashboard)

describe("app configuration", () => {
  it("is valid", () => {
    expect(() => app.guard()).not.toThrow()
  })
})
