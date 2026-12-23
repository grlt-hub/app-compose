import { Literal$, type Spot, Spot$, type SpotInternal } from "./definition"

const literal = <const T>(value: T): Spot<T> => {
  const spot: SpotInternal<T> = { [Spot$]: "literal", [Literal$]: value }

  return spot
}

export { literal }
