import { isInternal } from "@is"
import { isObject, LIBRARY_NAME, type BuiltInObject } from "@shared"
import type { ContextToSpot, SpotContext } from "./context"
import { build } from "./build"
import { Spot$, Target$, type LinkTable, type Spot, type SpotInternal, type Tag } from "./definition"
import { proxy } from "./lens"

const Wire$ = Symbol("$wire")

type Wire = { readonly [Wire$]: LinkTable }
type WalkState = { source: unknown; target: unknown }
type WireLink = { id: symbol; source: SpotInternal; path: string }

type WireConfig<Source, Target> = {
  source: Source & SpotContext<Source> & NoInfer<ContextToSpot<WireValue<Target>>>
  target: Target & WireTarget<Target>
}

type WireTarget<T> =
  T extends Tag<infer V>
    ? Tag<V>
    : T extends BuiltInObject | Spot<unknown>
      ? never
      : T extends object
        ? { [K in keyof T]-?: K extends symbol ? never : WireTarget<T[K]> }
        : never

type WireTargetValue<T> = T extends Spot<infer V> ? V : { readonly [K in keyof T]: WireValue<T[K]> }

// oxfmt-ignore
type WireValue<T> = (
  T extends unknown
    ? (value: WireTargetValue<T>) => void
    : never
) extends (value: infer V) => void
  ? V
  : never

const wire = <const Target, const Source>(config: WireConfig<Source, Target>): Wire => {
  const table = new Map<symbol, SpotInternal>()

  for (const { id, source, path } of walk(config))
    if (table.has(id)) throw new Error(`${LIBRARY_NAME} Duplicate target in Wire at "target${path}".`)
    else table.set(id, source)

  return { [Wire$]: table }
}

function* walk({ source, target }: WalkState, path: string = ""): Generator<WireLink, void, void> {
  if (!isObject(source) && !Array.isArray(source))
    throw new Error(`${LIBRARY_NAME} Invalid Wire source at "source${path}".`)

  /* spot */ if (isInternal.spot(target))
    if (target[Spot$] === "link")
      yield { id: target[Target$], source: isInternal.spot(source) ? source : build(source), path }
    else throw new Error(`${LIBRARY_NAME} Cannot wire a read-only Spot at "target${path}".`)
  else /* array */ if (Array.isArray(target)) {
    if (Array.isArray(source) && source.length !== target.length)
      throw new Error(`${LIBRARY_NAME} Wire tuples at "target${path}" must have the same length.`)

    const select = selector(source)
    for (const [index, child] of target.entries())
      yield* walk({ source: select(index), target: child }, `${path}.${index}`)
  } else /* shape */ if (isObject(target)) {
    const select = selector(source)
    for (const [key, child] of Object.entries(target))
      yield* walk({ source: select(key), target: child }, `${path}.${key}`)
  } else throw new Error(`${LIBRARY_NAME} Invalid Wire target at "target${path}".`)
}

const selector = (source: object) => {
  const view = isInternal.spot(source) ? proxy(source) : source

  return (key: string | number): unknown => Reflect.get(view, key)
}

export { Wire$, wire, type Wire }
