import { CodeEditor } from "./CodeEditor";

export function CssEditorTab({ css, onChange }: { css: string; onChange: (css: string) => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b bg-gray-50 px-4 py-2 text-xs text-gray-500">Styles applied to the preview and generated PDF.</div>
      <div className="min-h-0 flex-1 overflow-auto">
        <CodeEditor value={css} onChange={onChange} language="css" theme="dark" showFormat />
      </div>
    </div>
  );
}
