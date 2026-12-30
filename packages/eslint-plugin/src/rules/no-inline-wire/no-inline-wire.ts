import { valueMatchesSpecifier } from "@typescript-eslint/type-utils"
import { ESLintUtils, type TSESTree as Node } from "@typescript-eslint/utils"
import { PACKAGE_NAME, UNITS } from "@/shared/constants"
import { createRule } from "@/shared/create"

type LinkCall = Node.CallExpression & { callee: Node.MemberExpression; arguments: [Node.CallExpression] }

const importSelector = `ImportDeclaration[source.value=${PACKAGE_NAME.CORE}]`
const specifierSelector = `ImportSpecifier[imported.name=${UNITS.WIRE}]`
const link = { from: "package", package: PACKAGE_NAME.CORE, name: "link" } as const
const linkSelector = `CallExpression[callee.computed=false][callee.property.name=${link.name}][arguments.0.type="CallExpression"]`

export default createRule({
  name: "no-inline-wire",
  meta: {
    type: "suggestion",
    docs: {
      description: `Disallow passing \`${UNITS.WIRE}()\` directly to \`.link()\``,
    },
    messages: {
      inlineWire: "Assign the Wire to a variable before passing it to `.link()`.",
    },
    schema: [],
    hasSuggestions: false,
  },
  defaultOptions: [],
  create: (context) => {
    const services = ESLintUtils.getParserServices(context)
    const wires = new Set<Node.Node>()

    return {
      [`${importSelector} > ${specifierSelector}`]: (node: Node.ImportSpecifier) => {
        const [wire] = context.sourceCode.getDeclaredVariables(node)
        wire?.references.forEach(({ identifier }) => wires.add(identifier))
      },

      [linkSelector]: (node: LinkCall) => {
        const [{ callee }] = node.arguments
        if (!wires.has(callee)) return

        const { property } = node.callee
        if (!valueMatchesSpecifier(property, link, services.program, services.getTypeAtLocation(property))) return

        context.report({ node: callee, messageId: "inlineWire" })
      },
    }
  },
})
