import { Build$, Compute$, Optional$, Spot$, type ComputeStep, type SpotInternal } from "./definition"

/**
 * Creates a build context from a shape
 *
 * @internal
 */
const build = <T = unknown>(context: unknown, compute: ComputeStep[] = []): SpotInternal<T> => {
  return { [Spot$]: true, [Build$]: context, [Compute$]: compute, [Optional$]: false }
}

export { build }
