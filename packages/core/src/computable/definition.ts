import type { BuiltInObject, PhantomType } from "@shared"
import type { SpotToContext } from "./context"

const Spot$ = Symbol("$spot")
const Phantom$ = Symbol("$T")

const Literal$ = Symbol("$literal")

const Pointer$ = Symbol("$pointer")

const Source$ = Symbol("$source")
const Compute$ = Symbol("$compute")

const Target$ = Symbol("$target")

const Missing$ = Symbol("$missing")
const Optional$ = Symbol("$optional")

const BrokenLink$ = Symbol(/* internal */)

type SpotType = SpotKind.Any[typeof Spot$]

type Spot<out T> = { [Spot$]: SpotType; [Phantom$]?: PhantomType.Covariant<T> }
type SpotValue<T extends Spot<any>> = SpotToContext<T>

/**
 * A {@linkcode Spot} with a deferred source.
 */
type Tag<in out T> = { [Spot$]: "link"; [Phantom$]?: PhantomType.Invariant<T> }

type SpotProvider<T> = [T] extends [never]
  ? Spot<T>
  : [T] extends [Exclude<T & object, BuiltInObject | readonly unknown[]>]
    ? { readonly [Key in keyof T as Exclude<Key, symbol>]-?: SpotProvider<T[Key]> } & Spot<T>
    : Spot<T>

namespace Transform {
  export type Optional = typeof Optional$
  export type Fn = (source: unknown) => unknown
}

type Transform = Transform.Fn | Transform.Optional

namespace SpotKind {
  export type Literal = { [Spot$]: "literal"; [Literal$]: unknown }
  export type Reference = { [Spot$]: "reference"; [Pointer$]: symbol }
  export type Link = { [Spot$]: "link"; [Target$]: symbol }
  export type Computation = { [Spot$]: "computation"; [Source$]: unknown; [Compute$]: Transform; [Target$]?: symbol }

  export type Any = Literal | Reference | Link | Computation
}

type SpotInternal<T = unknown> = Spot<T> & SpotKind.Any

type Registry = Map<symbol, unknown>
type LinkTable = ReadonlyMap<symbol, SpotInternal | typeof BrokenLink$>

export { Compute$, Literal$, Missing$, Optional$, Pointer$, Spot$, Source$, Target$, BrokenLink$ }
export type { Tag, Transform, Registry, LinkTable, Spot, SpotInternal, SpotValue, SpotProvider, SpotKind }
