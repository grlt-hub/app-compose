import { AppComposeError } from "@error"
import { Missing$, type Transform } from "./definition"

const safe =
  (fn: (value: any) => unknown): Transform.Fn =>
  (value) => {
    try {
      return value === Missing$ ? Missing$ : /* USERLAND */ fn(value)
    } catch (error) {
      switch (true) {
        case error instanceof AppComposeError:
          throw error
        default:
          return Missing$
      }
    }
  }

export { safe }
