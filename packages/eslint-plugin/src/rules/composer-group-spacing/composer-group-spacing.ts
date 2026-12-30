import { AST_NODE_TYPES as NodeType, ASTUtils, type TSESLint, type TSESTree as Node } from "@typescript-eslint/utils"
import type { ChainedCall, ComposeCall, Method } from "@/shared/compose"
import { PACKAGE_NAME, UNITS } from "@/shared/constants"
import { createRule } from "@/shared/create"

const importSelector = `ImportDeclaration[source.value=${PACKAGE_NAME.CORE}]`
const specifierSelector = `ImportSpecifier[imported.name=${UNITS.COMPOSE}]`
const composeSelector = 'CallExpression[callee.type="Identifier"]'
const concurrentSelector =
  'CallExpression[callee.object.type="Identifier"][callee.computed=false][callee.property.name="concurrent"]'
const chainSelector =
  'CallExpression[callee.object.type="CallExpression"][callee.computed=false][callee.property.name=/^(meta|step|branch|link|observe|run|guard|graph)$/]'

export default createRule({
  name: "composer-group-spacing",
  meta: {
    type: "layout",
    fixable: "whitespace",
    docs: {
      description: "Separate method groups in multiline composition chains with a blank line",
    },
    messages: {
      missing: "Leave a blank line before `.{{name}}()`.",
    },
    schema: [],
  },
  defaultOptions: [],
  create: (context) => {
    const source = context.sourceCode
    const imports = new Set<string>()
    const chains = new Map<Node.CallExpression, Method[]>()

    const check = (methods: Method[]) => {
      if (methods.every(({ object, property }) => ASTUtils.isTokenOnSameLine(object, property))) return

      const names = new Set(methods.map(({ property }) => property.name))
      if (names.size === methods.length) return

      methods.forEach(({ property }, index) => {
        const previous = methods[index - 1]
        if (!previous || previous.property.name === property.name) return

        const gap = getInsertionPoint(source, property)
        if (!gap) return

        context.report({
          node: property,
          messageId: "missing",
          data: { name: property.name },
          fix: (fixer) => fixer.insertTextAfter(gap.prev, gap.lineBreaks > 0 ? "\n" : "\n\n"),
        })
      })
    }

    return {
      [`${importSelector} > ${specifierSelector}`]: (node: Node.ImportSpecifier) => void imports.add(node.local.name),

      [`${composeSelector}, ${concurrentSelector}`]: (node: ComposeCall) => {
        const { callee } = node
        const factory = callee.type === NodeType.Identifier ? callee : callee.object
        if (imports.has(factory.name)) chains.set(node, [])
      },

      [`${chainSelector}:exit`]: (node: ChainedCall) => {
        const methods = chains.get(node.callee.object)
        if (!methods) return

        methods.push(node.callee)
        chains.delete(node.callee.object)
        chains.set(node, methods)
      },

      "Program:exit": () => chains.forEach(check),
    }
  },
})

const getInsertionPoint = (source: Readonly<TSESLint.SourceCode>, property: Node.Identifier) => {
  const dot = source.getTokenBefore(property)!
  const before = source.getTokenBefore(dot)!
  const gaps = [...source.getCommentsBefore(dot), dot].map((next, index, tokens) => {
    const prev = tokens[index - 1] ?? before
    return { prev, lineBreaks: next.loc.start.line - prev.loc.end.line }
  })

  if (gaps.some(({ lineBreaks }) => lineBreaks > 1)) return
  return gaps.find(({ lineBreaks }) => lineBreaks > 0) ?? gaps.at(-1)
}
