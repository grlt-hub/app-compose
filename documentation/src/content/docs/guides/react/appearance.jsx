import { createTask, spot } from "@app-compose/core"
import { useStore } from "@nanostores/react"
import { selectedLanguage } from "./shared-spots"

const titles = {
  en: "Appearance",
  zh: "外观",
  hi: "रूप",
  es: "Apariencia",
  fr: "Apparence",
}

const widgets = spot("appearanceWidgets")

const task = createTask({
  meta: { name: "Appearance" },
  run: {
    context: {
      widgets,
      $selectedLanguage: selectedLanguage,
    },
    fn: (ctx) => {
      const Layout = () => {
        const lang = useStore(ctx.$selectedLanguage)

        return (
          <section>
            <h1>{titles[lang]}</h1>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
              {ctx.widgets.map((Widget, index) => (
                <Widget key={index} />
              ))}
            </div>
          </section>
        )
      }

      return Layout
    },
  },
})

const Appearance = {
  task,
  widgets,
}

export { Appearance }
