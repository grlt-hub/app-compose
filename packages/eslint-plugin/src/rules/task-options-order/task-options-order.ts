import { type TSESTree as Node, AST_NODE_TYPES as NodeType, type TSESLint } from "@typescript-eslint/utils"
import { isPlainProp, isSpread } from "@/shared/ast"
import { PACKAGE_NAME, UNITS } from "@/shared/constants"
import { createRule } from "@/shared/create"

const ORDER = {
  task: ["meta", "run", "enabled"],
  callback: ["context", "fn"],
}

const selector = {
  import: `ImportDeclaration[source.value=${PACKAGE_NAME.CORE}]`,
  method: `ImportSpecifier[imported.name=${UNITS.CREATE_TASK}]`,
  call: `[callee.type="Identifier"][arguments.length=1]`,
  argument: `ObjectExpression.arguments`,
}

export default createRule({
  name: "task-options-order",
  meta: {
    type: "problem",
    docs: {
      description: `Enforce options order for ${UNITS.CREATE_TASK}`,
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
        if (!isReorderable(config)) return

        const properties = config.properties.filter(isPlainProp)
        const ordered = sort(properties, ORDER.task)

        const currentOrder = orderKeys(properties, false)
        const correctOrder = orderKeys(ordered, true)
        if (currentOrder === correctOrder) return

        const parts = ordered.map((prop) => optionText(prop, source))
        const canSuggest = source.getCommentsInside(config).length === 0 && parts.every((part) => part !== null)

        const suggestion = {
          messageId: "changeOrder" as const,
          fix: (fixer: TSESLint.RuleFixer) => properties.map((prop, index) => fixer.replaceText(prop, parts[index]!)),
        }

        context.report({
          node: config,
          messageId: "invalidOrder",
          data: { correctOrder, currentOrder },
          suggest: canSuggest ? [suggestion] : undefined,
        })
      },
    }
  },
})

type Element = Node.ObjectExpression["properties"][number]
type Option = Node.Property & { key: Node.Identifier }

const rank = (key: string, order: readonly string[]) => {
  const index = order.indexOf(key)
  return index === -1 ? order.length : index
}

const sort = (properties: Option[], order: readonly string[]) =>
  properties.toSorted((a, b) => rank(a.key.name, order) - rank(b.key.name, order))

// A spread anchors a boundary — keys never cross it — so it only fits at the head or tail of a config.
const isLeadingSpread = (props: Element[], index: number) => props.slice(0, index).every(isSpread)
const isTrailingSpread = (props: Element[], index: number) => props.slice(index + 1).every(isSpread)

const isReorderable = (config: Node.ObjectExpression) =>
  config.properties.every((prop, index, props) =>
    isSpread(prop) ? isLeadingSpread(props, index) || isTrailingSpread(props, index) : isPlainProp(prop),
  )

const callback = ({ key, value }: Option) => {
  if (key.name !== "run" && key.name !== "enabled") return
  if (value.type === NodeType.ObjectExpression) return value
}

const orderKeys = (properties: Option[], ordered: boolean) =>
  properties
    .flatMap((prop) => {
      const fields = callback(prop)?.properties.filter(isPlainProp)
      if (!fields?.length) return [prop.key.name]
      const options = ordered ? sort(fields, ORDER.callback) : fields
      return options.map(({ key }) => `${prop.key.name}.${key.name}`)
    })
    .join(" -> ")

const optionText = (prop: Option, source: Readonly<TSESLint.SourceCode>): string | null => {
  const group = callback(prop)
  if (!group) return source.getText(prop)
  if (!isReorderable(group)) return null

  const fields = group.properties.filter(isPlainProp)
  const ordered = sort(fields, ORDER.callback)

  const parts = fields.flatMap((field, index) => [
    source.text.slice(fields[index - 1]?.range[1] ?? prop.range[0], field.range[0]),
    source.getText(ordered[index]!),
  ])
  const tail = source.text.slice(fields.at(-1)?.range[1] ?? prop.range[0], prop.range[1])

  return [...parts, tail].join("")
}
