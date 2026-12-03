import { compose, createTask, createWire, literal, tag } from "@app-compose/core"
import { describe, expect, it } from "vitest"
import { debug } from "../index"
import { setupConsoleLog } from "./_console"

const log = setupConsoleLog()

describe("debug — tag target", () => {
  it("renders a filled tag with its value", async () => {
    const apiUrl = tag<string>("api-url")

    const dbg = debug(apiUrl)

    await compose()
      .step(createWire({ meta: { name: "api-url" }, source: literal("https://example.com"), target: apiUrl }))
      .step(dbg)
      .run()

    expect(log.mock.calls).toMatchSnapshot()
  })

  it("renders a tag fed by a task result", async () => {
    const env = tag<{ name: string }>("env")
    const source = createTask({ meta: { name: "source" }, run: { fn: () => ({ name: "dev" }) } })

    const dbg = debug(env)

    await compose()
      .step(source)
      .step(createWire({ meta: { name: "env" }, source: source.result, target: env }))
      .step(dbg)
      .run()

    expect(log.mock.calls).toMatchSnapshot()
  })

  it("renders an unfilled tag as undefined", async () => {
    const missing = tag<string>("missing")

    const dbg = debug(missing)

    await compose().step(dbg).run()

    expect(log.mock.calls).toMatchSnapshot()
  })

  it("renders a filled tag alongside an unfilled one", async () => {
    const filled = tag<string>("filled")
    const unfilled = tag<string>("unfilled")

    const dbg = debug(filled, unfilled)

    await compose()
      .step(createWire({ meta: { name: "fill" }, source: literal("value"), target: filled }))
      .step(dbg)
      .run()

    expect(log.mock.calls).toMatchSnapshot()
  })
})
