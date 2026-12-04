import { AST_NODE_TYPES as NodeType, type TSESLint, type TSESTree as Node } from "@typescript-eslint/utils"
import { PACKAGE_NAME, UNITS } from "@/shared/constants"
import { createRule } from "@/shared/create"

const ORDER = ["meta", "source", "map", "target"]

const selector = {
  import: `ImportDeclaration[source.value=${PACKAGE_NAME.CORE}]`,
  method: `ImportSpecifier[imported.name=${UNITS.CREATE_WIRE}]`,
  call: `[callee.type="Identifier"][arguments.length=1]`,
  argument: `ObjectExpression.arguments`,
}

export default createRule({
  name: "wire-options-order",
  meta: {
    type: "problem",
    docs: {
      description: `Enforce options order for ${UNITS.CREATE_WIRE}`,
    },
    messages: {
      invalidOrder: `Order of options should be \`{{ correctOrder }}\`, but found \`{{ currentOrder }}\`.`,
      changeOrder: "Sort options to follow the recommended order.",
    },
    schema: [],
    hasSuggestions: true,
  },
  defaultOptions: [],
  create: (context) => {
    const source = context.sourceCode
    const imports = new Set<string>()

    type MethodCall = Node.CallExpression & { callee: Node.Identifier; arguments: [Node.ObjectExpression] }

    return {
      [`${selector.import} > ${selector.method}`]: (node: Node.ImportSpecifier) => void imports.add(node.local.name),

      [`CallExpression${selector.call}:has(> ${selector.argument})`]: (node: MethodCall) => {
        if (!imports.has(node.callee.name)) return

        const [config] = node.arguments

        const hasWeirdProperty = config.properties.some(isPropertyWeird)
        if (hasWeirdProperty) return

        const properties = config.properties as Option[]
        const current = properties.map(({ key }) => key.name)

        if (isOrdered(current)) return

        const ordered = properties.toSorted((a, b) => rank(a.key.name) - rank(b.key.name))
        const parts = ordered.map((prop) => source.getText(prop))

        const canSuggest = source.getCommentsInside(config).length === 0

        const suggestion = {
          messageId: "changeOrder" as const,
          fix: (fixer: TSESLint.RuleFixer) => properties.map((prop, index) => fixer.replaceText(prop, parts[index]!)),
        }

        context.report({
          node: config,
          messageId: "invalidOrder",
          data: {
            correctOrder: ordered.map(({ key }) => key.name).join(" -> "),
            currentOrder: current.join(" -> "),
          },
          suggest: canSuggest ? [suggestion] : undefined,
        })
      },
    }
  },
})

type Option = Node.Property & { key: Node.Identifier }

const isPropertyWeird = (prop: Node.ObjectLiteralElement): boolean => {
  if (prop.type === NodeType.SpreadElement) return true
  if (prop.computed) return true
  if (prop.key.type !== NodeType.Identifier) return true
  if (prop.kind !== "init") return true
  return false
}

const rank = (key: string) => {
  const index = ORDER.indexOf(key)
  return index === -1 ? ORDER.length : index
}

const isOrdered = (keys: string[]) => {
  let previous = -1

  for (const key of keys) {
    const next = rank(key)
    if (next < previous) return false
    else previous = next
  }

  return true
}
