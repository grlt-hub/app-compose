<script setup>
import { compose, createTask, createWire, literal } from "@app-compose/core"
import { createApp, h, onMounted } from "vue"
import { Appearance, appearanceWidgets } from "./appearance.js"
import { LanguageSelect, ThemeSelect } from "./features.js"
import { selectedLanguage, selectedTheme } from "./shared-tags.js"
import { ThemeProvider } from "./theme-provider.js"

// page-level — reads Tasks directly
const renderApp = createTask({
  meta: { name: "render-app" },
  run: {
    context: {
      AppearanceLayout: Appearance.result.ui.Layout,
      ThemeProvider: ThemeProvider.result.ui.Provider,
    },
    fn: (ctx) => {
      createApp({
        render: () => h(ctx.ThemeProvider, null, () => h(ctx.AppearanceLayout)),
      }).mount("#root")
    },
  },
})

onMounted(() => {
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
          { Widget: ThemeSelect.result.ui.Widget, key: literal(ThemeSelect.meta.name) },
          { Widget: LanguageSelect.result.ui.Widget, key: literal(LanguageSelect.meta.name) },
        ],
        target: appearanceWidgets,
      }),
    )
    .step([Appearance, ThemeProvider])
    .step(renderApp)
    .run()
})
</script>

<template>
  <div id="root"></div>
</template>
