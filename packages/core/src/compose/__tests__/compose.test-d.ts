import { compose, type Composable, type Composer } from "@compose"
import { literal, spot, wire } from "@computable"
import { describe, expectTypeOf, it } from "vitest"

const link = wire({ source: literal(1), target: spot<number>("target") })

describe("compose", () => {
  it("stays sequential through usage", () => {
    const app = compose()
      .meta({ name: "app" })
      .observe(() => undefined)
      .link(link)
      .step([compose.concurrent()])

    expectTypeOf(app).toEqualTypeOf<Composer.Seq>()
  })

  it("offers no branch", () => {
    const app = compose()

    expectTypeOf(app).not.toHaveProperty("branch")
  })
})

describe("compose.concurrent", () => {
  it("stays concurrent through usage", () => {
    const app = compose
      .concurrent()
      .observe(() => {})
      .meta({ name: "app" })
      .link(link)
      .branch(compose())

    expectTypeOf(app).toEqualTypeOf<Composer.Con>()
  })

  it("offers no step", () => {
    const app = compose.concurrent()

    expectTypeOf(app).not.toHaveProperty("step")
  })

  it("takes one composable per branch", () => {
    const app = compose.concurrent()

    expectTypeOf(app.branch).parameters.toEqualTypeOf<[child: Composable]>()
  })
})

describe("Composer", () => {
  const preset = (): Composer => compose.concurrent()

  it("stays closed through decoration", () => {
    const app = preset()
      .meta({ name: "app" })
      .observe(() => undefined)
      .link(link)

    expectTypeOf(app).toEqualTypeOf<Composer>()
  })

  it("offers no step", () => {
    const app = preset()

    expectTypeOf(app).not.toHaveProperty("step")
  })

  it("offers no branch", () => {
    const app = preset()

    expectTypeOf(app).not.toHaveProperty("branch")
  })

  it("fits a step", () => {
    const app = compose()

    expectTypeOf(app.step).toBeCallableWith(preset())
  })

  it("fits a branch", () => {
    const app = compose.concurrent()

    expectTypeOf(app.branch).toBeCallableWith(preset())
  })
})
