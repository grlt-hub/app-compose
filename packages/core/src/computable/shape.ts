import type { Context, ContextToSpot, SpotToContext } from "./context"
import type { Spot } from "./definition"
import { build } from "./build"
import { safe } from "./safe"

type Shape = {
  <Input = never>(source: NoInfer<ContextToSpot<Input>>): Spot<Input>
  <Input = never, Return = never>(
    source: NoInfer<ContextToSpot<Input>>,
    fn: (input: NoInfer<Input>) => Return,
  ): Spot<Return>

  <Source>(source: Source & Context<Source>): Spot<SpotToContext<Source>>
  <Source, Return>(
    source: Source & Context<Source>,
    fn: (input: NoInfer<SpotToContext<Source>>) => Return,
  ): Spot<Return>
}

const shape: Shape = <S, T>(ctxOrSpot: ContextToSpot<S> | Spot<S>, fn?: (from: NoInfer<S>) => T): Spot<T> =>
  build<T>(ctxOrSpot, fn ? [safe(fn)] : [])

export { shape }
