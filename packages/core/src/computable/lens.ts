import { LIBRARY_NAME } from "@shared"
import {
  Compute$,
  Missing$,
  Source$,
  Spot$,
  Target$,
  type Transform,
  type Spot,
  type SpotInternal,
  type SpotProvider,
} from "./definition"

const Self$ = Symbol(/* internal */)

const raise = () => {
  throw new Error(`${LIBRARY_NAME} Modifying a Reference is not allowed.`)
}

const reader =
  (property: string): Transform.Fn =>
  (value: any) =>
    value === Missing$ ? Missing$ : value?.[property]

const pipe =
  (prev: Transform.Fn, next: Transform.Fn): Transform.Fn =>
  (value) =>
    next(prev(value))

const projection = (spot: SpotInternal, property: string) => {
  const fn = reader(property)

  return spot[Spot$] === "computation" && typeof spot[Compute$] === "function" && spot[Target$] === undefined
    ? proxy({ ...spot, [Compute$]: pipe(spot[Compute$], fn) })
    : proxy({ [Spot$]: "computation", [Source$]: spot, [Compute$]: fn })
}

const get: ProxyHandler<SpotInternal>["get"] = (target, property, recv) =>
  typeof property === "string"
    ? projection(target, property)
    : property === Self$
      ? target
      : Reflect.get(target, property, recv)

const set: ProxyHandler<SpotInternal>["set"] = () => raise()

export const proxy = <T>(ref: SpotInternal<T>): SpotInternal<T> & SpotProvider<T> =>
  (proxy.unwrap(ref) === ref ? new Proxy(ref, { get, set }) : ref) as SpotInternal<T> & SpotProvider<T>

proxy.unwrap = <T>(lensable: Spot<T>): Spot<T> => (lensable as any)[Self$] ?? lensable
