import { Compute$, Optional$, Source$, Spot$, type Spot, type SpotInternal } from "./definition"
import { proxy } from "./lens"

/**
 * Mark a `Spot` as optional.
 */
const optional = <T>(spot: Spot<T>): Spot<T | undefined> => {
  const source = proxy.unwrap(spot)

  const target: SpotInternal<T | undefined> = { [Spot$]: "computation", [Source$]: source, [Compute$]: Optional$ }

  return target
}

export { optional }
