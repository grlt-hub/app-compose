import type { Composer } from "@compose"
import { type Spot, Spot$, type SpotInternal, type Tag, type Wire, Wire$ } from "@computable"
import { Execute$, type Runnable, type Task } from "@runnable"
import { isObject } from "@shared"

type AppComposeObject = Wire | Runnable | Composer

const is = {
  spot: (x: unknown): x is Spot<unknown> => isObject(x) && Spot$ in x,
  tag: (x: unknown): x is Tag<unknown> => is.spot(x) && x[Spot$] === "link",

  wire: (x: unknown): x is Wire => isObject(x) && Wire$ in x,

  runnable: (x: unknown): x is Runnable => isObject(x) && Execute$ in x,
  task: (x: unknown): x is Task<unknown> => is.runnable(x) && x.kind === "task",
}

const isInternal = {
  spot: (x: unknown): x is SpotInternal => isObject(x) && Spot$ in x,
}

export { is, isInternal, type AppComposeObject }
