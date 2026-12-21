import { useMemo, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { json } from "@codemirror/lang-json";
import { formatCode } from "./utils/formatCode";

const EXTENSION_FACTORIES = {
  html: () => html(),
  css: () => css(),
  json: () => json(),
};

export function CodeEditor({
  value,
  onChange,
  language,
  placeholder,
  theme = "light",
  showFormat = false,
}: {
  value: string;
  onChange: (value: string) => void;
  language: "html" | "css" | "json";
  placeholder?: string;
  theme?: "light" | "dark";
  showFormat?: boolean;
}) {
  const [formatting, setFormatting] = useState(false);
  const [formatError, setFormatError] = useState<string | null>(null);
  const errorTimerRef = useRef<number | null>(null);

  const extensions = useMemo(() => {
    const factory = EXTENSION_FACTORIES[language];
    return factory ? [factory()] : [];
  }, [language]);

  const handleFormat = async () => {
    setFormatting(true);
    try {
      const formatted = await formatCode(value, language);
      onChange(formatted);
      setFormatError(null);
    } catch (error) {
      setFormatError(error instanceof Error ? error.message : "Could not format code");
      if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
      errorTimerRef.current = window.setTimeout(() => setFormatError(null), 5000);
    } finally {
      setFormatting(false);
    }
  };

  return (
    <div className="relative h-full">
      {showFormat && (
        <div className="absolute right-3 top-2 z-10 flex items-center gap-2">
          {formatError && (
            <span className="max-w-xs truncate rounded bg-red-600/90 px-2 py-1 text-xs text-white" title={formatError}>
              {formatError}
            </span>
          )}
          <button
            type="button"
            onClick={handleFormat}
            disabled={formatting}
            className="rounded bg-gray-700 px-2 py-1 text-xs text-gray-200 opacity-70 hover:bg-gray-600 hover:opacity-100 disabled:opacity-40"
          >
            {formatting ? "Formatting…" : "Format"}
          </button>
        </div>
      )}
      <CodeMirror
        value={value}
        onChange={onChange}
        extensions={extensions}
        placeholder={placeholder}
        theme={theme}
        height="100%"
        className="h-full text-sm"
        basicSetup={{
          lineNumbers: true,
          highlightActiveLine: true,
          highlightActiveLineGutter: true,
          bracketMatching: true,
          closeBrackets: true,
          autocompletion: true,
          foldGutter: true,
        }}
      />
    </div>
  );
}
