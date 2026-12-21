import { useCallback, useEffect, useState } from "react";
import { CodeEditor } from "./CodeEditor";

export function JsonDataTab({
  sampleData,
  onChange,
}: {
  sampleData: Record<string, unknown>;
  onChange: (data: Record<string, unknown>) => void;
}) {
  const [jsonText, setJsonText] = useState(() => JSON.stringify(sampleData ?? {}, null, 2));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next = JSON.stringify(sampleData ?? {}, null, 2);
    setJsonText((prev) => {
      try {
        if (JSON.stringify(JSON.parse(prev)) === JSON.stringify(sampleData ?? {})) {
          return prev;
        }
      } catch {
        // keep syncing when current text is invalid JSON
      }
      return next;
    });
    setError(null);
  }, [sampleData]);

  const commitJson = useCallback(
    (value: string) => {
      try {
        const parsed = JSON.parse(value) as Record<string, unknown>;
        setError(null);
        onChange(parsed);
        return true;
      } catch (parseError) {
        setError(parseError instanceof Error ? parseError.message : "Invalid JSON");
        return false;
      }
    },
    [onChange],
  );

  return (
    <div className="flex h-full flex-col">
      <div className="border-b bg-gray-50 px-4 py-2 text-xs text-gray-500">
        Sample JSON data used for live preview and PDF generation.
      </div>
      {error && (
        <div className="border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">Invalid JSON: {error}</div>
      )}
      <div className="min-h-0 flex-1 overflow-auto">
        <CodeEditor
          value={jsonText}
          onChange={(value) => {
            setJsonText(value);
            commitJson(value);
          }}
          language="json"
          theme="dark"
          showFormat
        />
      </div>
    </div>
  );
}
