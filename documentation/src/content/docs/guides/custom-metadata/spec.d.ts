import "@app-compose/core"

declare module "@app-compose/core" {
  interface RunnableMeta {
    logger?: {
      severity: "info" | "error" | "fatal"
    }
  }

  interface ComposerMeta {
    logChannel?: string
  }
}
