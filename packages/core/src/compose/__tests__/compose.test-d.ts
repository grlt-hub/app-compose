import { compose, type Composable, type Composer } from "@compose"
import { describe, expectTypeOf, it } from "vitest"

describe("compose", () => {
  it("preserves sequential steps through decoration", () => {
    const app = compose()
      .meta({ name: "app" })
      .observe(() => {})
      .step([compose.concurrent()])

    expectTypeOf(app).toEqualTypeOf<Composer.Seq>()
    expectTypeOf(app).not.toHaveProperty("branch")
  })

  it("preserves concurrent branches through decoration", () => {
    const app = compose
      .concurrent()
      .observe(() => {})
      .meta({ name: "app" })
      .branch(compose())

    expectTypeOf(app).toEqualTypeOf<Composer.Con>()
    expectTypeOf(app).not.toHaveProperty("step")

    expectTypeOf(app.branch).parameters.toHaveProperty("length").toEqualTypeOf<1>()
    expectTypeOf(app.branch).parameter(0).toEqualTypeOf<Composable>()
  })

  it("keeps a preset's children closed through decoration", () => {
    const preset = (): Composer => compose.concurrent()

    const app = preset()
      .meta({ name: "app" })
      .observe(() => undefined)

    expectTypeOf(app).toEqualTypeOf<Composer>()
    expectTypeOf(app).not.toHaveProperty("step")
    expectTypeOf(app).not.toHaveProperty("branch")

    expectTypeOf(compose().step(app)).toEqualTypeOf<Composer.Seq>()
    expectTypeOf(compose.concurrent().branch(app)).toEqualTypeOf<Composer.Con>()
  })
})
