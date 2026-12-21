import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";

export type SaveStatus = "idle" | "dirty" | "saving" | "saved" | "error";

function SaveStatusLabel({ status, lastSavedAt }: { status: SaveStatus; lastSavedAt: Date | null }) {
  if (status === "saving") {
    return (
      <span className="flex items-center gap-2 text-xs text-gray-500">
        <Spinner className="h-3.5 w-3.5 text-gray-500" />
        Saving...
      </span>
    );
  }
  if (status === "error") return <span className="text-xs text-red-600">Save failed</span>;
  if (status === "dirty") return <span className="text-xs text-amber-600">Unsaved changes</span>;
  if (status === "saved" && lastSavedAt) {
    return <span className="text-xs text-green-600">Saved {lastSavedAt.toLocaleTimeString()}</span>;
  }
  return <span className="text-xs text-gray-400">No changes</span>;
}

export function EditorToolbar({
  name,
  onNameChange,
  saveStatus,
  lastSavedAt,
  onSave,
  pdfUrl,
  actions,
}: {
  name: string;
  onNameChange: (name: string) => void;
  saveStatus: SaveStatus;
  lastSavedAt: Date | null;
  onSave: () => void;
  pdfUrl?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-white px-4">
      <div className="flex min-w-0 items-center gap-3">
        <Link to="/" className="text-gray-400 hover:text-gray-600" title="All templates" aria-label="All templates">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <img src="/logo.svg" alt="" className="hidden h-7 w-7 sm:block" />
        <input
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          aria-label="Template name"
          className="min-w-0 max-w-[320px] rounded-md border border-transparent bg-transparent px-2 py-1 text-base font-semibold text-gray-800 hover:border-gray-200 focus:border-primary focus:outline-none"
        />
        <SaveStatusLabel status={saveStatus} lastSavedAt={lastSavedAt} />
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {pdfUrl && (
          <a
            href={pdfUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-primary hover:opacity-90"
          >
            <ExternalLink className="h-4 w-4" />
            Open PDF
          </a>
        )}
        {actions}
        <Button size="sm" className="h-9 px-4" onClick={onSave} disabled={saveStatus === "saving"}>
          {saveStatus === "saving" && <Spinner className="h-3.5 w-3.5 text-white" />}
          Save
        </Button>
      </div>
    </div>
  );
}

export function EditorTabs<T extends string>({
  tabs,
  active,
  onChange,
  children,
}: {
  tabs: Array<{ id: T; label: string }>;
  active: T;
  onChange: (tab: T) => void;
  children?: ReactNode;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b bg-gray-50 px-2 xl:gap-2 xl:px-4">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`whitespace-nowrap px-3 py-3 text-sm font-medium xl:px-4 ${
            active === tab.id ? "border-b-2 border-primary text-primary" : "text-gray-500 hover:text-gray-700"
          }`}
        >
          {tab.label}
        </button>
      ))}
      {children}
    </div>
  );
}
