import type { ContextToSpot, SpotContext, SpotToContext } from "./context"
import type { Spot } from "./definition"
import { build } from "./build"
import { safe } from "./safe"

type Shape = {
  <Value = never>(source: NoInfer<ContextToSpot<Value>>): Spot<Value>
  <Value = never, Return = never>(
    source: NoInfer<ContextToSpot<Value>>,
    fn: (input: NoInfer<Value>) => Return,
  ): Spot<Return>

  <Source>(source: Source & SpotContext<Source>): Spot<SpotToContext<Source>>
  <Source, Return>(
    source: Source & SpotContext<Source>,
    fn: (input: NoInfer<SpotToContext<Source>>) => Return,
  ): Spot<Return>
}

const shape: Shape = <S, T>(ctxOrSpot: ContextToSpot<S> | Spot<S>, fn?: (from: NoInfer<S>) => T): Spot<T> =>
  build<T>(ctxOrSpot, fn ? [safe(fn)] : [])

export { shape }
