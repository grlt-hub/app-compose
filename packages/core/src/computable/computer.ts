import { isInternal } from "@is"
import { isObject, LIBRARY_NAME, type AnyShape } from "@shared"
import {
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

const createComputer = (runtime: Runtime): Computer => {
  return { compute: createReader(runtime, "compute"), peek: createReader(runtime, "peek") }
}

const createReader = ({ link, registry }: Runtime, mode: keyof Computer): Reader => {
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
            const value = evaluate(spot)
            if (mode === "compute") registry.set(target, value)
            return value
          }
        else return evaluate(spot)

      default:
        throw /* unknown unit */ new Error(`${LIBRARY_NAME} Invalid Unit.`)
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

        return source ? resolve(source) : Missing$
      }

      case "computation": {
        const source = context(spot[Source$])

        if (typeof spot[Compute$] === "function") return source === Missing$ ? Missing$ : spot[Compute$](source)
        else return source === Missing$ ? undefined : source
      }

      default:
        throw /* unknown unit */ new Error(`${LIBRARY_NAME} Invalid Unit.`)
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
      const out: unknown[] = Array.from({ length: value.length })

      for (let i = 0; i < value.length; i++) if ((out[i] = context(value[i])) === Missing$) return Missing$

      return out
    } else throw new Error(`${LIBRARY_NAME} Literal value found in context: ${String(value)}.`)
  }

  return resolve as Reader
}

export { createComputer, type Computer }
