import type { TSESTree as Node } from "@typescript-eslint/utils"
import esquery from "esquery"
import { PACKAGE_NAME, UNITS } from "@/shared/constants"
import { createRule } from "@/shared/create"

type ESTreeNode = Parameters<typeof esquery.matches>[0]

const importSelector = `ImportDeclaration[source.value=${PACKAGE_NAME.CORE}]`
const specifierSelector = `ImportSpecifier[imported.name=${UNITS.WIRE}]`
const WIRE_CALL = esquery.parse(":function CallExpression > Identifier.callee")

export default createRule({
  name: "prefer-static-wire",
  meta: {
    type: "suggestion",
    docs: {
      description: `Disallow \`${UNITS.WIRE}()\` calls inside functions`,
    },
    messages: {
      dynamicWire: `Call \`${UNITS.WIRE}()\` outside functions.`,
    },
    schema: [],
    hasSuggestions: false,
  },
  defaultOptions: [],
  create: (context) => ({
    [`${importSelector} > ${specifierSelector}`]: (node: Node.ImportSpecifier) => {
      const source = context.sourceCode
      const [wire] = source.getDeclaredVariables(node)

      wire?.references
        .filter(({ identifier }) =>
          esquery.matches(
            identifier as ESTreeNode,
            WIRE_CALL,
            source.getAncestors(identifier).reverse() as ESTreeNode[],
          ),
        )
        .forEach(({ identifier }) => context.report({ node: identifier, messageId: "dynamicWire" }))
    },
  }),
})
