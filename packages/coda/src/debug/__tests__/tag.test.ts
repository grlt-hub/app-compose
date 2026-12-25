import { compose, createTask, wire, literal, spot } from "@app-compose/core"
import { describe, expect, it } from "vitest"
import { debug } from "../index"
import { setupConsoleLog } from "./_console"

const log = setupConsoleLog()

describe("debug — tag target", () => {
  it("renders a filled tag with its value", async () => {
    const apiUrl = spot<string>("api-url")

    const dbg = debug(apiUrl)

    await compose()
      .link(wire({ source: literal("https://example.com"), target: apiUrl }))
      .step(dbg)
      .run()

    expect(log.mock.calls).toMatchSnapshot()
  })

  it("renders a tag fed by a task result", async () => {
    const env = spot<{ name: string }>("env")
    const source = createTask({ meta: { name: "source" }, run: { fn: () => ({ name: "dev" }) } })

    const dbg = debug(env)

    await compose()
      .step(source)
      .link(wire({ source: source.result, target: env }))
      .step(dbg)
      .run()

    expect(log.mock.calls).toMatchSnapshot()
  })

  it("renders an unfilled tag as undefined", async () => {
    const missing = spot<string>("missing")

    const dbg = debug(missing)

    await compose().step(dbg).run()

    expect(log.mock.calls).toMatchSnapshot()
  })

  it("renders a filled tag alongside an unfilled one", async () => {
    const filled = spot<string>("filled")
    const unfilled = spot<string>("unfilled")

    const dbg = debug(filled, unfilled)

    await compose()
      .link(wire({ source: literal("value"), target: filled }))
      .step(dbg)
      .run()

    expect(log.mock.calls).toMatchSnapshot()
  })
})
