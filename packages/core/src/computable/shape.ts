import { identity } from "@shared"
import type { ContextToSpot, SpotContext, SpotToContext } from "./context"
import { Compute$, Source$, Spot$, Target$, type Spot, type SpotInternal } from "./definition"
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

const shape: Shape = <S, T>(ctxOrSpot: ContextToSpot<S> | Spot<S>, fn?: (from: NoInfer<S>) => T): Spot<T> => {
  const symbol = Symbol(/* shaped */)
  const compute = fn ? safe(fn) : identity

  const spot: SpotInternal<T> = { [Spot$]: "computation", [Source$]: ctxOrSpot, [Compute$]: compute, [Target$]: symbol }

  return spot
}

export { shape }
