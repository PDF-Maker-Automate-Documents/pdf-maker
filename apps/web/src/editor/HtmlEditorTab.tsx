import { useState } from "react";
import { Info } from "lucide-react";
import { CodeEditor } from "./CodeEditor";

const MODE_LABELS: Record<string, string> = {
  header: "Header",
  footer: "Footer",
};

const CONVERTAPI_HF_CLASSES = [
  { className: "pageNumber", label: "Current page number", snippet: '<span class="pageNumber"></span>' },
  { className: "totalPages", label: "Total page count", snippet: '<span class="totalPages"></span>' },
  { className: "title", label: "Document title (template name)", snippet: '<span class="title"></span>' },
  { className: "date", label: "Print date/time", snippet: '<span class="date"></span>' },
];

export function HtmlEditorTab({
  mode,
  html,
  onChange,
  showPageFieldsButton = true,
}: {
  mode: string;
  html: string;
  onChange: (html: string) => void;
  showPageFieldsButton?: boolean;
}) {
  const [helpOpen, setHelpOpen] = useState(false);

  const insertSnippet = (snippet: string) => {
    const current = html || "";
    const sep = current && !current.endsWith("\n") ? "\n" : "";
    onChange(`${current}${sep}${snippet}`);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-2">
        <span className="text-xs font-medium text-gray-600">Editing: {MODE_LABELS[mode] || mode} (HTML)</span>
        {showPageFieldsButton && (
          <button
            type="button"
            onClick={() => setHelpOpen((open) => !open)}
            aria-expanded={helpOpen}
            aria-label="Page metadata class help"
            className={`flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
              helpOpen ? "bg-blue-100 text-blue-700" : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
            }`}
          >
            <Info className="h-4 w-4" />
            Page fields
          </button>
        )}
      </div>

      {helpOpen && (
        <div className="border-b border-blue-100 bg-blue-50 px-4 py-3">
          <p className="text-xs text-blue-900">
            ConvertAPI fills these empty classed tags in the header/footer on every PDF page. Preview shows sample values (
            <code className="rounded bg-blue-100 px-1">1</code>, <code className="rounded bg-blue-100 px-1">1</code>, today,
            template name). Use inline CSS to style them.
          </p>
          <ul className="mt-2 space-y-1.5">
            {CONVERTAPI_HF_CLASSES.map((item) => (
              <li key={item.className} className="flex items-center justify-between gap-3">
                <div className="min-w-0 text-xs text-blue-900">
                  <code className="rounded bg-blue-100 px-1 font-semibold">.{item.className}</code>
                  <span className="ml-2 text-blue-800">{item.label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => insertSnippet(item.snippet)}
                  className="shrink-0 rounded border border-blue-300 bg-white px-2 py-0.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                >
                  Insert
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-auto">
        <CodeEditor
          value={html}
          onChange={onChange}
          language="html"
          theme="dark"
          showFormat
          placeholder={`<p style="font-size: 10px; text-align: center;">Acme Corp — {{ invoice_number }}</p>`}
        />
      </div>
    </div>
  );
}
