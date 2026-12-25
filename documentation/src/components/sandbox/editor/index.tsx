import { useSandpack, type SandpackPredefinedTemplate } from "@codesandbox/sandpack-react"
import MonacoEditor, { type OnMount } from "@monaco-editor/react"
import { editor, Uri } from "monaco-editor/editor"
import * as typescript from "monaco-editor/languages/features/typescript/register"
import { useEffect, useId, useMemo } from "react"
import { useTheme } from "../useTheme"
import { APP_CODA_DTS, APP_COMPOSE_DTS } from "./compose-types"
import "./monaco"

const useFileLanguage = (template: SandpackPredefinedTemplate, activeFile: string) =>
  useMemo(() => {
    if (activeFile.endsWith(".ts") || activeFile.endsWith(".tsx")) return "typescript"
    if (activeFile.endsWith(".js") || activeFile.endsWith(".jsx")) return "javascript"
    if (activeFile.endsWith(".json")) return "json"
    if (activeFile.endsWith(".css")) return "css"
    switch (template) {
      case "react-ts":
      case "vite-react-ts":
      case "vanilla-ts":
        return "typescript"
      case "react":
      case "vite-react":
      case "vanilla":
        return "javascript"
      default:
        return "plaintext"
    }
  }, [template, activeFile])

const beforeMount = () => {
  const currentOptions = typescript.typescriptDefaults.getCompilerOptions()

  typescript.typescriptDefaults.setCompilerOptions({
    ...currentOptions,
    jsx: typescript.JsxEmit.Preserve,
  })

  typescript.typescriptDefaults.addExtraLib(APP_COMPOSE_DTS, "file:///node_modules/@types/app-compose__core/index.d.ts")

  typescript.typescriptDefaults.addExtraLib(APP_CODA_DTS, "file:///node_modules/@types/app-compose__coda/index.d.ts")
}

// Cmd/Ctrl+S formats the document with Monaco's built-in formatter instead of opening the
// browser's "Save page" dialog. Monaco swallows the keydown while the editor is focused, so the
// prompt never fires; pressed outside the editor, the browser default still applies.
const onMount: OnMount = (editor, monaco) => {
  editor.addAction({
    id: "format-on-save",
    label: "Format Document",
    keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS],
    run: (ed) => {
      ed.getAction("editor.action.formatDocument")?.run()
    },
  })
}

const useEditorTheme = () => {
  const theme = useTheme()

  return useMemo(() => (theme === "dark" ? "vs-dark" : "vs"), [theme])
}

const options = {
  minimap: { enabled: false },
  lineNumbers: "on",
  renderValidationDecorations: "on",
  stickyScroll: { enabled: false },
} as const

// Keep imports and declarations available to TypeScript while another tab is active.
const InactiveFile = ({ path, code }: { path: string; code: string }) => {
  useEffect(() => {
    const uri = Uri.file(path)
    const model = editor.getModel(uri) ?? editor.createModel(code, "typescript", uri)
    return () => model.dispose()
  }, [path, code])

  return null
}

type Props = {
  template: SandpackPredefinedTemplate
}

const Editor = (props: Props) => {
  const { sandpack } = useSandpack()
  const directory = "/" + useId()
  const activeFile = sandpack.activeFile
  const activeCode = sandpack.files[activeFile].code
  const otherFiles = sandpack.visibleFiles.filter((path) => path !== activeFile && path.endsWith(".ts"))
  const language = useFileLanguage(props.template, activeFile)
  const theme = useEditorTheme()
  const onChange = (code: string | undefined) => {
    sandpack.updateFile(activeFile, code ?? "", true)
  }

  return (
    <>
      {otherFiles.map((path) => (
        <InactiveFile key={path} path={directory + path} code={sandpack.files[path].code} />
      ))}
      <MonacoEditor
        path={otherFiles.length ? Uri.file(directory + activeFile).toString() : undefined}
        language={language}
        theme={theme}
        value={activeCode}
        onChange={onChange}
        beforeMount={beforeMount}
        onMount={onMount}
        options={options}
      />
    </>
  )
}

export { Editor }
