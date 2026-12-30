import type { TSESTree as Node } from "@typescript-eslint/utils"

type ComposeCall = Node.CallExpression & {
  callee: Node.Identifier | (Node.MemberExpression & { object: Node.Identifier })
}

type Method = Node.MemberExpression & {
  object: Node.CallExpression
  property: Node.Identifier
  computed: false
}

type ChainedCall = Node.CallExpression & { callee: Method }

export type { ComposeCall, Method, ChainedCall }
