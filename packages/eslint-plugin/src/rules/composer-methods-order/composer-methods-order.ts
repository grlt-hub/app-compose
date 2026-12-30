import { AST_NODE_TYPES as NodeType, type TSESLint, type TSESTree as Node } from "@typescript-eslint/utils"
import type { ChainedCall, ComposeCall } from "@/shared/compose"
import { PACKAGE_NAME, UNITS } from "@/shared/constants"
import { createRule } from "@/shared/create"
import { isOrdered, rank } from "@/shared/order"

const ORDER = ["meta", "step", "branch", "link", "observe"]

const importSelector = `ImportDeclaration[source.value=${PACKAGE_NAME.CORE}]`
const specifierSelector = `ImportSpecifier[imported.name=${UNITS.COMPOSE}]`
const composeSelector = 'CallExpression[callee.type="Identifier"]'
const concurrentSelector =
  'CallExpression[callee.object.type="Identifier"][callee.computed=false][callee.property.name="concurrent"]'
const chainSelector = `CallExpression[callee.object.type="CallExpression"][callee.computed=false][callee.property.name=/^(${ORDER.join("|")})$/]`

type MethodCall = { name: string; range: Node.Range }

export default createRule({
  name: "composer-methods-order",
  meta: {
    type: "problem",
    docs: {
      description: "Enforce method order in composition chains",
    },
    messages: {
      invalidOrder: "Methods should follow the order `{{ correctOrder }}`.",
      changeOrder: "Sort methods to follow the recommended order.",
    },
    schema: [],
    hasSuggestions: true,
  },
  defaultOptions: [],
  create: (context) => {
    const source = context.sourceCode
    const imports = new Set<string>()
    const chains = new Map<Node.CallExpression, MethodCall[]>()

    const check = (methods: MethodCall[], chain: Node.CallExpression) => {
      const current = methods.map(({ name }) => name)
      if (isOrdered(current, ORDER)) return

      const ordered = methods.toSorted((a, b) => rank(a.name, ORDER) - rank(b.name, ORDER))
      const parts = ordered.map(({ range }) => source.text.slice(...range))
      const canSuggest = source.getCommentsInside(chain).length === 0

      const suggestion = {
        messageId: "changeOrder" as const,
        fix: (fixer: TSESLint.RuleFixer) =>
          methods.map(({ range }, index) => fixer.replaceTextRange(range, parts[index]!)),
      }

      context.report({
        node: chain,
        messageId: "invalidOrder",
        data: { correctOrder: ORDER.filter((name) => current.includes(name)).join(" -> ") },
        suggest: canSuggest ? [suggestion] : undefined,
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
        const { object, property } = node.callee
        const methods = chains.get(object)
        if (!methods) return

        methods.push({ name: property.name, range: [property.range[0], node.range[1]] })
        chains.delete(object)
        chains.set(node, methods)
      },

      "Program:exit": () => chains.forEach(check),
    }
  },
})
