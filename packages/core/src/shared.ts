import { AppComposeError } from "./error"

type AnyShape = Record<string, unknown>
type Eventual<T> = Promise<T> | T

type BuiltInObject =
  | null
  | undefined
  | boolean
  | string
  | number
  | Date
  | RegExp
  | Int8Array
  | Uint8Array
  | Uint8ClampedArray
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array
  | Float32Array
  | Float64Array
  | ReadonlyMap<unknown, unknown>
  | ReadonlySet<unknown>
  | WeakMap<object, unknown>
  | WeakSet<object>
  | ArrayBuffer
  | DataView
  | Function
  | Promise<unknown>
  | Generator
  | { readonly [Symbol.toStringTag]: string }

// oxfmt-ignore
namespace PhantomType {
  export type Covariant<out T> =    { readonly read: T                                 }
  export type Contravariant<in T> = {                   readonly write: (_: T) => void }
  export type Invariant<in out T> = { readonly read: T; readonly write: (_: T) => void }
}

const LIBRARY_NAME = AppComposeError.TAG

const isObject = (x: unknown): x is object => Object.prototype.toString.call(x) === "[object Object]"

// consider a later optimisation to avoid an intermediate array
const setUnion = <T>(left: ReadonlySet<T>, right: ReadonlySet<T>): Set<T> => new Set([...left, ...right])

const unique = <T>(list: Iterable<T>): T[] => [...new Set(list)]

const identity = <T>(x: T): T => x
const T = (): true => true

export { LIBRARY_NAME, T, identity, isObject, setUnion, unique }
export type { AnyShape, BuiltInObject, Eventual, PhantomType }
