import { AST_NODE_TYPES as NodeType, type TSESTree as Node } from "@typescript-eslint/utils"
import { PACKAGE_NAME, UNITS } from "@/shared/constants"
import { createRule } from "@/shared/create"

const importSelector = `ImportDeclaration[source.value=${PACKAGE_NAME.CORE}]`
const specifierSelector = `ImportSpecifier[imported.name=${UNITS.COMPOSE}]`
const composeSelector = 'CallExpression[callee.type="Identifier"]'
const concurrentSelector =
  'CallExpression[callee.object.type="Identifier"][callee.computed=false][callee.property.name="concurrent"]'
const chainSelector = 'CallExpression[callee.object.type="CallExpression"][callee.computed=false]'

export default createRule({
  name: "require-compose-meta",
  meta: {
    type: "suggestion",
    docs: { description: "Require a `.meta()` call on each composition" },
    messages: { missingMeta: "This composition is missing metadata. Add `.meta(...)` to its chain." },
    schema: [],
    hasSuggestions: false,
  },
  defaultOptions: [],
  create: (context) => {
    const imports = new Set<string>()
    const withMeta = new WeakSet<Node.CallExpression>()

    type ChainedCall = Node.CallExpression & {
      callee: Node.MemberExpression & { object: Node.CallExpression; computed: false }
    }
    type FactoryCall = Node.CallExpression & {
      callee: Node.Identifier | (Node.MemberExpression & { object: Node.Identifier })
    }

    return {
      [`${importSelector} > ${specifierSelector}`]: (node: Node.ImportSpecifier) => void imports.add(node.local.name),

      [chainSelector]: (node: ChainedCall) => {
        if (!imports.size) return
        if (node.callee.property.name === "meta" || withMeta.has(node)) withMeta.add(node.callee.object)
      },

      [`${composeSelector}, ${concurrentSelector}`]: (node: FactoryCall) => {
        const { callee } = node
        const factory = callee.type === NodeType.Identifier ? callee : callee.object
        if (!imports.has(factory.name) || withMeta.has(node)) return
        context.report({ node, messageId: "missingMeta" })
      },
    }
  },
})
