import type { Composer } from "@compose"
import { type Spot, Spot$, type SpotInternal, type Wire, Wire$ } from "@computable"
import { Execute$, type Runnable, type Task } from "@runnable"
import { isObject } from "@shared"

type AppComposeObject = Wire | Runnable | Composer

const is = {
  spot: <T>(x: T): x is T & object & Spot<unknown> => isObject(x) && Spot$ in x,

  wire: (x: unknown): x is Wire => isObject(x) && Wire$ in x,

  runnable: (x: unknown): x is Runnable => isObject(x) && Execute$ in x,
  task: <T>(x: T): x is T & object & Task<unknown> => is.runnable(x) && x.kind === "task",
}

const isInternal = {
  spot: (x: unknown): x is SpotInternal => isObject(x) && Spot$ in x,
}

export { is, isInternal, type AppComposeObject }
