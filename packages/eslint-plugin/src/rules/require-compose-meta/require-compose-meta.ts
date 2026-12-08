import type { compose } from "@app-compose/core"
import { AST_NODE_TYPES as NodeType, ASTUtils, type TSESLint, type TSESTree as Node } from "@typescript-eslint/utils"
import { PACKAGE_NAME, UNITS } from "@/shared/constants"
import { createRule } from "@/shared/create"

const importSelector = `ImportDeclaration[source.value=${PACKAGE_NAME.CORE}] > ImportSpecifier[imported.name=${UNITS.COMPOSE}]`
const variants = { concurrent: true } satisfies Record<keyof typeof compose, true>

function hasMeta(receiver: Node.CallExpression, scope: TSESLint.Scope.Scope): boolean {
  while (receiver.parent.type === NodeType.MemberExpression && receiver.parent.object === receiver) {
    const member = receiver.parent
    const call = member.parent
    if (call.type !== NodeType.CallExpression || call.callee !== member) break
    if (ASTUtils.getPropertyName(member, scope) === "meta") return true
    receiver = call
  }
  return false
}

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
  create: ({ sourceCode, report }) => ({
    [importSelector](node: Node.ImportSpecifier) {
      const [binding] = sourceCode.getDeclaredVariables(node)
      for (const { identifier, from: scope } of binding?.references ?? []) {
        const member = identifier.parent
        let callee: Node.Node = identifier
        if (member.type === NodeType.MemberExpression && member.object === identifier) {
          const name = ASTUtils.getPropertyName(member, scope)
          if (!name || !Object.hasOwn(variants, name)) continue
          callee = member
        }
        const call = callee.parent
        if (call?.type === NodeType.CallExpression && call.callee === callee && !hasMeta(call, scope)) {
          report({ node: call, messageId: "missingMeta" })
        }
      }
    },
  }),
})
