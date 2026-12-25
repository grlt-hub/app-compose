import { createTask } from "@app-compose/core"
import { useStore } from "@nanostores/react"
import { useEffect } from "react"
import { selectedTheme } from "./shared-spots"

const task = createTask({
  meta: { name: "ThemeProvider" },
  run: {
    context: { $theme: selectedTheme },
    fn: (ctx) => {
      const Provider = ({ children }) => {
        const theme = useStore(ctx.$theme)

        useEffect(() => {
          document.body.style.background = theme === "dark" ? "#222" : "#fff"
          document.body.style.color = theme === "dark" ? "#eee" : "#111"
        }, [theme])

        return <>{children}</>
      }

      return Provider
    },
  },
})

const ThemeProvider = {
  task,
}

export { ThemeProvider }
