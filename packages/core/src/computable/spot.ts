import { identity } from "@shared"
import {
  Compute$,
  Source$,
  type Spot,
  Spot$,
  type SpotInternal,
  type SpotProvider,
  type Tag,
  Target$,
} from "./definition"
import { proxy } from "./lens"

const spot = <T = never>(name: string): Tag<T> & SpotProvider<T> => {
  const spot: SpotInternal<T> = { [Spot$]: "link", [Target$]: Symbol(`Spot[${name}]`) }

  return proxy(spot) as Tag<T> & SpotProvider<T>
}

spot.readonly = <T>(spot: Spot<T>): SpotProvider<T> => {
  const source = proxy.unwrap(spot)

  const readonly: SpotInternal<T> = { [Spot$]: "computation", [Source$]: source, [Compute$]: identity }

  return proxy(readonly)
}

export { spot }
