import { compose, createTask } from "@app-compose/core"
import { themeSelectFeature } from "./theme-select"

const themeSelect = createTask({
  meta: { name: "theme-select" },
  run: { fn: () => themeSelectFeature() },
  enabled: { fn: () => false },
})

const languageSelect = createTask({
  meta: { name: "language-select" },
  run: {
    fn: async () => {
      const { languageSelectFeature } = await import("./language-select")
      return languageSelectFeature()
    },
  },
  // Change false to true to load the language module.
  enabled: { fn: () => false },
})

const definition = compose().step([themeSelect, languageSelect])

definition.run()
