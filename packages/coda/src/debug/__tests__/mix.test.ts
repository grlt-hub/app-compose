import { compose, createTask, wire, literal, spot } from "@app-compose/core"
import { describe, expect, it } from "vitest"
import { debug } from "../index"
import { setupConsoleLog } from "./_console"

const log = setupConsoleLog()

describe("debug — mixed targets", () => {
  it("renders task + tag + spot together", async () => {
    const source = createTask({ meta: { name: "source" }, run: { fn: () => ({ env: "dev" }) } })
    const apiUrl = spot<string>("api-url")
    const flag = literal({ flag: true })

    const dbg = debug(source, apiUrl, flag)

    await compose()
      .step(source)
      .link(wire({ source: literal("https://example.com"), target: apiUrl }))
      .step(dbg)
      .run()

    expect(log.mock.calls).toMatchSnapshot()
  })

  it("threads options.name through the group header", async () => {
    const source = createTask({ meta: { name: "source" }, run: { fn: () => 1 } })

    const dbg = debug({ name: "post-login" }, source)

    await compose().step(source).step(dbg).run()

    expect(log.mock.calls).toMatchSnapshot()
  })
})
