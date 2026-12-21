import CodeMirror from "@uiw/react-codemirror";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { json } from "@codemirror/lang-json";

const extensions = {
  html: [html()],
  css: [css()],
  json: [json()],
};

export function CodeEditor({
  value,
  onChange,
  language,
}: {
  value: string;
  onChange: (value: string) => void;
  language: "html" | "css" | "json";
}) {
  return (
    <CodeMirror
      value={value}
      height="100%"
      theme="light"
      extensions={extensions[language]}
      onChange={onChange}
      className="h-full text-sm"
    />
  );
}
