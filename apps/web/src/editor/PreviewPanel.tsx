import { Eye, FileDown } from "lucide-react";
import { Spinner } from "@/components/Spinner";

export function PreviewPanel({
  title = "Preview",
  subtitle,
  html,
  src,
  emptyText = "Click Preview to render the template with your sample data",
  error,
  loading = false,
  generating,
  onRefresh,
  onGeneratePdf,
}: {
  title?: string;
  subtitle: string;
  html?: string;
  src?: string;
  emptyText?: string;
  error: string;
  loading?: boolean;
  generating: boolean;
  onRefresh?: () => void;
  onGeneratePdf: () => void;
}) {
  const busy = loading || generating;

  return (
    <div className="flex h-full flex-col bg-[#f2f5fa]">
      <div className="flex items-center justify-between border-b bg-white px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-gray-800">{title}</h2>
          <p className="mt-0.5 truncate text-xs text-gray-500">{subtitle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              {loading ? <Spinner className="h-4 w-4 text-white" /> : <Eye className="h-4 w-4" />}
              Preview
            </button>
          )}
          <button
            type="button"
            onClick={onGeneratePdf}
            disabled={generating}
            className="flex items-center gap-2 rounded-md bg-green-600 px-4 py-2 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {generating ? <Spinner className="h-4 w-4 text-white" /> : <FileDown className="h-4 w-4" />}
            Generate PDF
          </button>
        </div>
      </div>

      {error && (
        <div className="whitespace-pre-wrap border-b border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-700">
          <p className="font-semibold text-red-800">Template error</p>
          <p className="mt-1">{error}</p>
        </div>
      )}

      <div className="relative min-h-0 flex-1 overflow-auto p-4">
        {busy && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#f2f5fa]/80">
            <Spinner className="h-10 w-10" />
          </div>
        )}
        {src || html ? (
          <iframe
            title={title}
            className="h-full min-h-[400px] w-full border-0 bg-white shadow-sm"
            {...(src ? { src } : { srcDoc: html })}
          />
        ) : (
          <div className="flex h-full min-h-[300px] items-center justify-center rounded-lg border border-dashed border-gray-300 bg-white px-6 text-center text-sm text-gray-400">
            {emptyText}
          </div>
        )}
      </div>
    </div>
  );
}
