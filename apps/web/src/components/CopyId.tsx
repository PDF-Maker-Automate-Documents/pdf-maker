import { useState } from "react";

export function CopyId({ id, label = "ID" }: { id: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const showHint = copied;

  return (
    <button
      type="button"
      onClick={copy}
      title={copied ? "Copied" : "Click to copy"}
      className="group relative mt-2 flex max-w-[340px] text-left text-xs text-gray-500"
    >
      <span className={`min-w-0 truncate ${showHint ? "invisible" : "group-hover:invisible"}`}>
        {label}:<span className="ml-1">{id}</span>
      </span>
      <span
        className={`pointer-events-none absolute inset-y-0 left-0 font-bold text-gray-600 ${
          copied ? "inline" : "hidden group-hover:inline"
        }`}
      >
        {copied ? "(Copied)" : "(Click to copy)"}
      </span>
    </button>
  );
}
