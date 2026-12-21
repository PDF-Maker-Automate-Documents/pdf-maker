import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { useOutsideClick } from "@/lib/useOutsideClick";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

export function TemplateFilterSelect({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (templateId: string) => void;
  className?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim());

  const close = useCallback(() => setOpen(false), []);
  useOutsideClick(rootRef, close, open);

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const query = useMemo(() => {
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: "0" });
    if (debouncedSearch) params.set("q", debouncedSearch);
    return params.toString();
  }, [debouncedSearch]);

  const templates = useQuery({
    queryKey: ["templates", "filter", query],
    queryFn: () => api.listTemplates(query),
    enabled: open,
    placeholderData: (previous) => previous,
  });

  const selected = useQuery({
    queryKey: ["template", value],
    queryFn: () => api.getTemplate(value),
    enabled: Boolean(value),
    retry: false,
  });

  const options = templates.data?.templates ?? [];
  const selectedName = selected.data?.template.name;
  const label = value ? selectedName || value : "All templates";

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label="Filter by template"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex h-10 w-full items-center justify-between rounded-lg border border-input bg-white py-0 pl-3 pr-3 text-left text-sm text-gray-700 shadow-sm focus:border-primary focus:outline-none"
      >
        <span className="min-w-0 truncate">{label}</span>
        <ChevronDown className="ml-3 h-4 w-4 shrink-0 text-gray-500" />
      </button>
      {open && (
        <div className="absolute z-20 mt-1 w-full min-w-[240px] rounded-lg border bg-white p-2 shadow-lg">
          <div className="mb-2 flex h-9 items-center rounded-md border px-2">
            <Search className="mr-2 h-4 w-4 shrink-0 text-gray-400" />
            <input
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search templates"
              className="h-full w-full bg-transparent text-sm text-gray-700 outline-none"
            />
          </div>
          <ul role="listbox" className="max-h-56 overflow-auto">
            <li>
              <button
                type="button"
                role="option"
                aria-selected={!value}
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full rounded-md px-2 py-1.5 text-left text-sm text-gray-700 hover:bg-blue-50",
                  !value && "bg-blue-50 font-medium",
                )}
              >
                All templates
              </button>
            </li>
            {value && !options.some((template) => template.id === value) && (
              <li>
                <button
                  type="button"
                  role="option"
                  aria-selected
                  onClick={() => setOpen(false)}
                  className="flex w-full rounded-md bg-blue-50 px-2 py-1.5 text-left text-sm font-medium text-gray-700"
                >
                  {selectedName || value}
                </button>
              </li>
            )}
            {templates.isLoading && options.length === 0 ? (
              <li className="px-2 py-2 text-xs text-gray-500">Loading templates...</li>
            ) : templates.isError ? (
              <li className="px-2 py-2 text-xs text-red-600">Could not load templates.</li>
            ) : options.length === 0 ? (
              <li className="px-2 py-2 text-xs text-gray-500">No templates match.</li>
            ) : (
              options.map((template) => (
                <li key={template.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={template.id === value}
                    onClick={() => {
                      onChange(template.id);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full rounded-md px-2 py-1.5 text-left text-sm text-gray-700 hover:bg-blue-50",
                      template.id === value && "bg-blue-50 font-medium",
                    )}
                  >
                    <span className="truncate">{template.name}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
