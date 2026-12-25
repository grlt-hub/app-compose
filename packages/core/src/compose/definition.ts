import type { Spot, Wire } from "@computable"
import type { Runnable } from "@runnable"
import type { ComposeObserver as Observer } from "./observer"

const Observer$ = Symbol("$observer")
const Children$ = Symbol("$children")
const Link$ = Symbol("$link")

interface ComposerMeta {
  name?: string
}

type Meta = Readonly<Partial<ComposerMeta>>

namespace ComposeNode {
  export type Seq = Readonly<{ type: "seq"; meta: Meta; [Observer$]: Observer[]; [Children$]: Any[]; [Link$]: Wire[] }>
  export type Con = Readonly<{ type: "con"; meta: Meta; [Observer$]: Observer[]; [Children$]: Any[]; [Link$]: Wire[] }>
  export type Run = Readonly<{ type: "run"; runnable: Runnable }>

  export type Any = Seq | Con | Run
}

type Scope = { get: <T>(spot: Spot<T>) => T | undefined }

export { Observer$, Children$, Link$ }
export type { ComposeNode, ComposerMeta, Meta as ReadonlyMeta, Scope }
