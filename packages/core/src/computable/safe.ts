import { Missing$, type ComputeStep } from "./definition"

export const safe =
  (fn: (value: any) => unknown): ComputeStep =>
  (value) => {
    try {
      return value !== Missing$ ? /* USERLAND */ fn(value) : Missing$
    } catch {
      return Missing$
    }
  }
