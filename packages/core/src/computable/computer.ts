// oxlint-disable unicorn/no-new-array - performance
import { AmbiguousSourceError, DependencyCycleError, InvalidShapeError, RecursiveReadError } from "@error"
import { isInternal } from "@is"
import { isObject, type AnyShape } from "@shared"
import {
  BrokenLink$,
  Compute$,
  Literal$,
  Missing$,
  Pointer$,
  Source$,
  Spot$,
  Target$,
  type Registry,
  type LinkTable,
  type SpotInternal,
} from "./definition"

type Runtime = {
  readonly link: LinkTable
  readonly registry: Registry
}

type Reader = <T>(spot: SpotInternal<T>) => T | typeof Missing$

type Computer = {
  /**
   * Peek at a current `Registry` and resolve a `Spot` using the state right now,
   * without affecting future reads. A fallback may be returned if the source is not yet available.
   *
   * @returns The current resolved value, or `Missing$` if a source is not available.
   */
  peek: Reader

  /**
   * Resolve a `Spot` and preserve this and intermediate computation results in `Registry`.
   *
   * @returns The final resolved value, or `Missing$` if a source is not available.
   */
  compute: Reader
}

const createComputer = ({ link, registry }: Runtime): Computer => {
  const active: symbol[] = []
  let mode: keyof Computer | undefined

  const read =
    (next: keyof Computer): Reader =>
    <T>(spot: SpotInternal<T>) => {
      if (mode !== undefined) throw new RecursiveReadError()
      else mode = next

      try {
        return resolve(spot) as T | typeof Missing$
      } finally {
        mode = undefined
      }
    }

  const resolve = (spot: SpotInternal): unknown => {
    switch (spot[Spot$]) {
      case "literal":
      case "reference":
        return evaluate(spot)

      case "link":
      case "computation":
        const target = spot[Target$]

        if (target)
          if (registry.has(target)) return registry.get(target)
          else {
            const value = withLock(target, evaluate, spot)

            if (mode === "compute") registry.set(target, value)
            return value
          }
        else return evaluate(spot)

      default:
        throw /* unknown unit */ new InvalidShapeError(spot)
    }
  }

  const evaluate = (spot: SpotInternal): unknown => {
    switch (spot[Spot$]) {
      case "literal":
        return spot[Literal$]

      case "reference":
        return registry.has(spot[Pointer$]) ? registry.get(spot[Pointer$]) : Missing$

      case "link": {
        const source = link.get(spot[Target$])

        switch (source) {
          case BrokenLink$:
            throw new AmbiguousSourceError(spot[Target$])
          case undefined:
            return Missing$
          default:
            return resolve(source)
        }
      }

      case "computation": {
        const source = context(spot[Source$])

        if (typeof spot[Compute$] === "function") return source === Missing$ ? Missing$ : spot[Compute$](source)
        else return source === Missing$ ? undefined : source
      }

      default:
        throw /* unknown unit */ new InvalidShapeError(spot)
    }
  }

  const context = (value: unknown): unknown => {
    if (isObject(value))
      if (isInternal.spot(value)) return resolve(value)
      else {
        const out: AnyShape = {}

        for (const key of Object.keys(value))
          if ((out[key] = context(value[key as keyof typeof value])) === Missing$) return Missing$

        return out
      }
    else if (Array.isArray(value)) {
      const out: unknown[] = new Array(value.length)

      for (let i = 0; i < value.length; i++) if ((out[i] = context(value[i])) === Missing$) return Missing$

      return out
    } else throw new InvalidShapeError(value)
  }

  const withLock = <T, R>(target: symbol, fn: (arg: T) => R, arg: T): R => {
    if (active.includes(target)) throw new DependencyCycleError(target)
    else active.push(target)

    try {
      return fn(arg)
    } finally {
      active.pop()
    }
  }

  return { compute: read("compute"), peek: read("peek") }
}

export { createComputer, type Computer }
