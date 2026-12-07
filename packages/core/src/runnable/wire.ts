import type { ContextToSpot, Spot, SpotToContext } from "@computable"
import { build, Missing$, reference, safe, type SpotProvider } from "@computable"
import { is } from "@is"
import { identity, isObject, LIBRARY_NAME, type BuiltInObject } from "@shared"
import {
  Context$,
  Dispatch$,
  Execute$,
  type Runnable,
  type RunnableDispatch,
  type RunnableInternal,
  type RunnableMeta,
} from "./definition"

const Tag$ = Symbol("$tag")
const WritableTag$ = Symbol("$tag:writable")

type Tag<in out T> = {
  readonly [Tag$]: symbol
  readonly [WritableTag$]: true
  readonly name: string
  readonly value: SpotProvider<T>
}

type ReadonlyTag<out T> = {
  readonly [Tag$]: symbol
  readonly name: string
  readonly value: SpotProvider<T>
}

const tag = <T = never>(name: string): Tag<T> => {
  const id = Symbol(`Tag[${name}]`)

  return { [Tag$]: id, [WritableTag$]: true, name, value: reference.lensed<T>(id) }
}

tag.readonly = <T>(tag: ReadonlyTag<T>): ReadonlyTag<T> => {
  if (WritableTag$ in tag) {
    const { [WritableTag$]: _, ...rest } = tag
    return rest
  } else return tag
}

type Wire = Runnable<"wire">

type WireSource<T> =
  T extends Spot<unknown>
    ? T
    : T extends BuiltInObject | ReadonlyTag<unknown>
      ? never
      : T extends object
        ? { [K in keyof T]: K extends symbol ? never : WireSource<T[K]> }
        : never

type WireTarget<T> =
  T extends ReadonlyTag<infer V>
    ? Tag<V>
    : T extends BuiltInObject | Spot<unknown>
      ? never
      : T extends object
        ? { [K in keyof T]: K extends symbol ? never : WireTarget<T[K]> }
        : never

type WireTargetValue<T> =
  T extends ReadonlyTag<infer V> ? V : T extends object ? { readonly [K in keyof T]: WireValue<T[K]> } : never

// oxfmt-ignore
type WireValue<T> = (
  T extends unknown
    ? (value: WireTargetValue<T>) => void
    : never
) extends (value: infer V) => void
  ? V
  : never

type WireMap<Source, Result> = (value: NoInfer<SpotToContext<Source>>) => Result

type WireConfig<Source, Target, Result> = {
  meta: RunnableMeta
  source: Source & WireSource<Source>
  target: Target & WireTarget<Target>
} & (
  | { map: WireMap<Source, Result> }
  | { source: NoInfer<ContextToSpot<WireValue<Target>>>; map?: WireMap<Source, Result> }
)

type WireExecution = { value: unknown }
type WireEntry = { tag: Tag<unknown>; fn: (result: WireExecution) => unknown }

const pluck =
  (path: PropertyKey[]) =>
  ({ value }: WireExecution): unknown =>
    value !== Missing$ ? path.reduce<any>((acc, key) => acc?.[key], value) : Missing$

function* walk(shape: unknown, path: PropertyKey[] = []): Generator<WireEntry> {
  if (is.tag.writable(shape)) yield { tag: shape, fn: pluck(path) }
  else if (is.tag.readonly(shape))
    throw new Error(`${LIBRARY_NAME} Read-only tag "${shape.name}" can't be a Wire target at path "${path.join(".")}".`)
  else if (Array.isArray(shape))
    for (let index = 0; index < shape.length; index++) yield* walk(shape[index], [...path, index])
  else if (isObject(shape))
    for (const key of Object.keys(shape)) yield* walk(shape[key as keyof typeof shape], [...path, key])
  else throw new Error(`${LIBRARY_NAME} Invalid shape ${String(shape)} provided to Wire at path "${path.join(".")}".`)
}

const createWire = <
  const Target,
  const Source = ContextToSpot<WireValue<Target>>,
  const Result extends WireValue<Target> = WireValue<Target>,
>(
  config: WireConfig<Source, Target, Result>,
): Wire => {
  const tags: Set<Tag<unknown>> = new Set()
  const dispatch: RunnableDispatch<WireExecution> = {}

  const map = config.map ? safe(config.map) : identity

  for (const entry of walk(config.target))
    if (tags.has(entry.tag))
      throw new Error(`${LIBRARY_NAME} Duplicate tag "${entry.tag.name}" found in Wire destination.`)
    else void (tags.add(entry.tag), (dispatch[entry.tag[Tag$]] = entry.fn))

  const wire: RunnableInternal<WireExecution> & Wire = {
    kind: "wire",
    meta: Object.freeze(config.meta),

    [Context$]: build(config.source),
    [Execute$]: (ctx) => ({ value: map(ctx) }),
    [Dispatch$]: dispatch,
  }

  return wire
}

export { createWire, tag, Tag$, WritableTag$, type ReadonlyTag, type Tag, type Wire }
