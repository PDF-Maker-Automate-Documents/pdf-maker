import { useState } from "react";

export function CopyId({ id, label = "ID" }: { id: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button type="button" onClick={copy} className="group mt-2 flex max-w-[340px] text-left text-xs text-gray-500">
      {label}:
      <span className="ml-1 truncate">{id}</span>
      <span className={`ml-2 shrink-0 font-bold text-gray-600 ${copied ? "inline" : "hidden group-hover:inline"}`}>
        {copied ? "(Copied)" : "(Click to copy)"}
      </span>
    </button>
  );
}
