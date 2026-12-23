import type { Spot } from "@computable"
import type { AppComposeObject } from "@is"
import type { BuiltInObject } from "@shared"

type ContextToSpot<T> = Spot<T> | ([T] extends [BuiltInObject] ? never : ContextShapeToSpot<T>)
type ContextShapeToSpot<T> = { readonly [K in keyof T]: K extends symbol ? never : ContextToSpot<T[K]> }

type SpotToContext<T> =
  T extends Spot<infer Value>
    ? Value
    : T extends BuiltInObject
      ? never
      : T extends object
        ? { [Key in keyof T]: SpotToContext<T[Key]> }
        : never

type SpotContext<T> = (T & Spot<any>) | NoInfer<SpotContextShape<T>>
type SpotContextShape<T> = T extends BuiltInObject | AppComposeObject
  ? never
  : T extends object
    ? { [Key in keyof T]-?: Key extends symbol ? never : SpotContext<T[Key]> }
    : never

export type { ContextToSpot, SpotContext, SpotToContext }
