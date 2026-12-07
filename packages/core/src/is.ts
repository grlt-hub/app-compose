import type { Composer } from "@compose"
import { Spot$, type Spot } from "@computable"
import {
  Execute$,
  Tag$,
  WritableTag$,
  type AnyTag,
  type ReadonlyTag,
  type Runnable,
  type Tag,
  type Task,
  type Wire,
} from "@runnable"
import { isObject } from "@shared"

type AppComposeObject = AnyTag | Runnable | Composer

const tag = {
  is: (x: unknown): x is AnyTag => isObject(x) && Tag$ in x,
  readonly: (x: unknown): x is ReadonlyTag<unknown> & { readonly [WritableTag$]?: never } =>
    is.tag(x) && !(WritableTag$ in x),
  writable: (x: unknown): x is Tag<unknown> => is.tag(x) && WritableTag$ in x,
}

const is = {
  spot: (x: unknown): x is Spot<unknown> => isObject(x) && Spot$ in x,

  tag: Object.assign(tag.is, { readonly: tag.readonly, writable: tag.writable }),

  runnable: (x: unknown): x is Runnable => isObject(x) && Execute$ in x,

  task: (x: unknown): x is Task<unknown> => is.runnable(x) && x.kind === "task",
  wire: (x: unknown): x is Wire => is.runnable(x) && x.kind === "wire",
}

export { is, type AppComposeObject }
