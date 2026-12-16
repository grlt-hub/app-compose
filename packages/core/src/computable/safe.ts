import { Missing$, type Transform } from "./definition"

const safe =
  (fn: (value: any) => unknown): Transform.Fn =>
  (value) => {
    try {
      return value === Missing$ ? Missing$ : /* USERLAND */ fn(value)
    } catch {
      return Missing$
    }
  }

export { safe }
