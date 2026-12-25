import { Pointer$, Spot$, type SpotInternal, type SpotProvider } from "./definition"
import { proxy } from "./lens"

const reference = <T>(id: symbol): SpotInternal<T> => ({ [Spot$]: "reference", [Pointer$]: id })

reference.lensed = <T>(id: symbol): SpotProvider<T> => proxy(reference(id))

export { reference, type SpotProvider }
