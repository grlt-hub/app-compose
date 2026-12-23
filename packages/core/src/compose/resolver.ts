import {
  BrokenLink$,
  Compute$,
  type LinkTable,
  Optional$,
  Pointer$,
  Source$,
  Spot$,
  type SpotInternal,
  type SpotKind,
  Target$,
} from "@computable"
import { isInternal } from "@is"
import { isObject, setUnion } from "@shared"

// oxfmt-ignore
namespace SpotAnalysis {
  export type Signature        = { type: "signature";         required: ReadonlySet<symbol>; optional: ReadonlySet<symbol>; refchain: ReadonlySet<symbol> }
  export type AmbiguousSource  = { type: "ambiguous-source";  ref: symbol;    path: readonly symbol[] }
  export type CyclicDependency = { type: "cyclic-dependency"; ref: symbol;    path: readonly symbol[] }
  export type InvalidShape     = { type: "invalid-shape";     value: unknown; path: readonly symbol[] }
}

type SpotAnalysis =
  | SpotAnalysis.Signature
  | SpotAnalysis.AmbiguousSource
  | SpotAnalysis.CyclicDependency
  | SpotAnalysis.InvalidShape

// oxfmt-ignore
const BLANK_SIGNATURE: SpotAnalysis.Signature = { type: "signature", required: new Set(), optional: new Set(), refchain: new Set() }
const BLANK_PATH: readonly symbol[] = []

const createResolver = (link: LinkTable, table: Map<symbol, SpotAnalysis>) => {
  const resolve = (spot: SpotInternal): SpotAnalysis => {
    const key = keyOf(spot)

    return key ? (table.get(key) ?? resolveOnce(key, spot)) : visit(spot)
  }

  const resolveOnce = (key: symbol, spot: SpotInternal): SpotAnalysis => {
    try {
      table.set(key, { type: "cyclic-dependency", ref: key, path: BLANK_PATH })
      const analysis = visit(spot)
      table.set(key, analysis)

      return analysis
    } catch (error) {
      throw (table.delete(key), error)
    }
  }

  const visit = (spot: SpotInternal): SpotAnalysis => {
    // oxfmt-ignore
    switch (spot[Spot$]) {
      case "literal":     return BLANK_SIGNATURE
      case "reference":   return inspect.reference(spot)
      case "link":        return inspect.link(spot)
      case "computation": return inspect.computation(spot)
      default:            return { type: "invalid-shape", value: spot, path: BLANK_PATH }
    }
  }

  const inspect = {
    reference: (spot: SpotKind.Reference): SpotAnalysis => dependency(spot[Pointer$]),

    link: (spot: SpotKind.Link): SpotAnalysis => {
      const target = spot[Target$]
      const source = link.get(target)

      // oxfmt-ignore
      switch (source) {
        case BrokenLink$: return { type: "ambiguous-source", ref: target, path: [target] }
        case undefined:   return dependency(target)
        default:          return follow(target, resolve(source))
      }
    },

    computation: (spot: SpotKind.Computation): SpotAnalysis => {
      const incoming = traverseShape(spot[Source$])
      const analysis = collect(incoming)

      return spot[Compute$] === Optional$ ? optional(analysis) : analysis
    },
  }

  function* traverseShape(value: unknown): Generator<SpotAnalysis, void, void> {
    if (isInternal.spot(value)) yield resolve(value)
    else if (Array.isArray(value)) for (let i = 0; i < value.length; i++) yield* traverseShape(value[i])
    else if (isObject(value)) for (const key of Object.keys(value)) yield* traverseShape(Reflect.get(value, key))
    else yield { type: "invalid-shape", value, path: BLANK_PATH }
  }

  return resolve
}

const keyOf = (spot: SpotInternal): symbol | undefined => {
  // oxfmt-ignore
  switch (spot[Spot$]) {
    case "reference":   return spot[Pointer$]
    case "link":
    case "computation": return spot[Target$]
    default:            return undefined
  }
}

const follow = (target: symbol, analysis: SpotAnalysis): SpotAnalysis =>
  analysis.type === "signature"
    ? { ...analysis, refchain: new Set(analysis.refchain).add(target) }
    : { ...analysis, path: [target, ...analysis.path] }

const optional = (analysis: SpotAnalysis): SpotAnalysis =>
  analysis.type === "signature" && analysis.required.size > 0
    ? { ...analysis, required: BLANK_SIGNATURE.required, optional: setUnion(analysis.required, analysis.optional) }
    : analysis

const dependency = (ref: symbol): SpotAnalysis => ({ ...BLANK_SIGNATURE, required: new Set<symbol>().add(ref) })

const collect = (stream: Iterable<SpotAnalysis>): SpotAnalysis => {
  const signatures: SpotAnalysis.Signature[] = []

  for (const analysis of stream)
    if (analysis.type !== "signature") return analysis
    else if (analysis !== BLANK_SIGNATURE) signatures.push(analysis)

  return mergeSignatures(signatures)
}

const mergeSignatures = (signatures: readonly SpotAnalysis.Signature[]): SpotAnalysis.Signature => {
  if (signatures.length === 0) return BLANK_SIGNATURE
  if (signatures.length === 1) return signatures[0]!

  const required = new Set<symbol>()
  const optional = new Set<symbol>()
  const refchain = new Set<symbol>()

  for (const signature of signatures) {
    for (const ref of signature.required) required.add(ref)
    for (const ref of signature.optional) optional.add(ref)
    for (const ref of signature.refchain) refchain.add(ref)
  }

  for (const ref of required) optional.delete(ref)

  return { type: "signature", required, optional, refchain }
}

export { createResolver, type SpotAnalysis }
