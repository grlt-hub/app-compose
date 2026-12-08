import { compose, createTask, createWire, literal } from "@app-compose/core"
import { createRoot } from "react-dom/client"
import { Appearance, appearanceWidgets } from "./appearance"
import { LanguageSelect, ThemeSelect } from "./features"
import { selectedTheme, selectedLanguage } from "./shared-tags"
import { ThemeProvider } from "./theme-provider"

// page-level — reads Tasks directly
const renderApp = createTask({
  meta: { name: "render-app" },
  run: {
    context: {
      AppearanceLayout: Appearance.result.ui.Layout,
      ThemeProvider: ThemeProvider.result.ui.Provider,
    },
    fn: (ctx) => {
      const root = createRoot(document.getElementById("root"))
      root.render(
        <ctx.ThemeProvider>
          <ctx.AppearanceLayout />
        </ctx.ThemeProvider>,
      )
    },
  },
})

compose()
  .step([ThemeSelect, LanguageSelect])
  // fill features data into shared tags
  .step([
    createWire({
      meta: { name: "preferences" },
      source: {
        theme: ThemeSelect.result.api.$theme,
        language: LanguageSelect.result.api.$language,
      },
      target: { theme: selectedTheme, language: selectedLanguage },
    }),
  ])
  // collect feature widgets into one tag
  .step(
    createWire({
      meta: { name: "appearanceWidgets" },
      source: [
        {
          Widget: ThemeSelect.result.ui.Widget,
          key: literal(ThemeSelect.meta.name),
        },
        {
          Widget: LanguageSelect.result.ui.Widget,
          key: literal(LanguageSelect.meta.name),
        },
      ],
      target: appearanceWidgets,
    }),
  )
  .step([Appearance, ThemeProvider])
  .step(renderApp)
  .run()
