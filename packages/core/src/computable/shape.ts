import type { ContextToSpot } from "./context"
import type { Spot } from "./definition"
import { build } from "./build"
import { safe } from "./safe"

function shape<S, T>(spot: Spot<S>, fn: (from: S) => T): Spot<T>

function shape<T>(ctx: ContextToSpot<T>): Spot<T>
function shape<S, T>(ctx: ContextToSpot<S>, fn: (from: NoInfer<S>) => T): Spot<T>

function shape<S, T>(ctxOrSpot: ContextToSpot<S> | Spot<S>, fn?: (from: NoInfer<S>) => T): Spot<T> {
  return build<T>(ctxOrSpot, fn ? [safe(fn)] : [])
}

export { shape }
