import { compose, createTask, literal, spot, wire } from "@app-compose/core"

const apiUrl = spot("apiUrl")
const baseUrl = spot("baseUrl")

const auth = createTask({
  meta: { name: "auth" },
  run: {
    context: apiUrl,
    fn: (url) => ({ url, token: "example" }),
  },
})

const dashboard = createTask({
  meta: { name: "dashboard" },
  run: {
    context: auth.result.token,
    fn: (token) => ({ loggedIn: Boolean(token) }),
  },
})

const wiring = wire({ source: literal("/api"), target: apiUrl })

// oxfmt-ignore
const definition = compose()
  .step(auth)
  // Uncomment to add the same Task twice.
  // .step(auth)
  .step(dashboard)
  // Uncomment to supply apiUrl twice.
  // .link(wire({ source: literal("/v2"), target: apiUrl }))
  // Uncomment to supply a Spot that no Task reads.
  // .link(wire({ source: literal("/"), target: baseUrl }))
  // Comment out to leave apiUrl without a source.
  .link(wiring)

describe("app configuration", () => {
  it("is valid", () => {
    expect(() => definition.guard()).not.toThrow()
  })
})
