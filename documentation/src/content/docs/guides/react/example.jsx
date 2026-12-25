import { compose, createTask, wire } from "@app-compose/core"
import { createRoot } from "react-dom/client"
import { Appearance } from "./appearance"
import { LanguageSelect, ThemeSelect } from "./features"
import { selectedTheme, selectedLanguage } from "./shared-spots"
import { ThemeProvider } from "./theme-provider"

// page-level — reads Tasks directly
const renderApp = createTask({
  meta: { name: "render-app" },
  run: {
    context: {
      AppearanceLayout: Appearance.task.result,
      ThemeProvider: ThemeProvider.task.result,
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

const preferences = wire({
  source: {
    theme: ThemeSelect.task.result.api.$theme,
    language: LanguageSelect.task.result.api.$language,
  },
  target: { theme: selectedTheme, language: selectedLanguage },
})

// oxfmt-ignore
const widgets = wire({
  source: [
    ThemeSelect.task.result.ui.Widget,
    LanguageSelect.task.result.ui.Widget,
  ],
  target: Appearance.widgets,
})

const definition = compose()
  .step([ThemeSelect.task, LanguageSelect.task])
  .step([Appearance.task, ThemeProvider.task])
  .step(renderApp)
  .link(preferences)
  .link(widgets)

definition.run()
