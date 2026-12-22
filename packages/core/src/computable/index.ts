export { build } from "./build"
export { createComputer, type Computer } from "./computer"
export type { ContextToSpot, SpotContext, SpotToContext } from "./context"
export {
  Literal$,
  Missing$,
  Optional$,
  Spot$,
  Target$,
  BrokenLink$,
  Pointer$,
  Source$,
  Compute$,
  type SpotKind,
  type Registry,
  type Spot,
  type SpotInternal,
  type SpotValue,
  type LinkTable,
  type Tag,
} from "./definition"
export { literal } from "./literal"
export { optional } from "./optional"
export { reference, type SpotProvider } from "./reference"
export { safe } from "./safe"
export { shape } from "./shape"
export { spot } from "./spot"
export { wire, type Wire, Wire$ } from "./wire"
