import { type Computer, Missing$, type Spot, type SpotInternal } from "@computable"
import type { Scope } from "./definition"

const createScope = (computer: Computer): Scope => {
  return {
    get: <T>(spot: Spot<T>): T | undefined => {
      const value = computer.peek(spot as SpotInternal<T>)
      return value === Missing$ ? undefined : (value as T)
    },
  }
}

export { createScope }
