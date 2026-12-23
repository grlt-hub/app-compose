import { identity } from "@shared"
import { Compute$, Source$, Spot$, type SpotInternal, type Transform } from "./definition"

/**
 * Creates a build context from a shape
 *
 * @internal
 */
const build = <T = unknown>(context: unknown, compute: Transform.Fn = identity): SpotInternal<T> => {
  return { [Spot$]: "computation", [Source$]: context, [Compute$]: compute }
}

export { build }
