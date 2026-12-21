import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, History } from "lucide-react";
import { CopyId } from "@/components/CopyId";
import { PageHeader } from "@/components/PageHeader";
import { Spinner } from "@/components/Spinner";
import { StatusPill } from "@/components/StatusPill";
import { TemplateTypeBadge } from "@/components/TemplateTypeBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableMessage, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { openAuthedFile } from "@/lib/files";
import { editorPath } from "@/lib/templates";

export function RunsPage() {
  const runs = useQuery({ queryKey: ["runs"], queryFn: () => api.listRuns() });
  const templates = useQuery({ queryKey: ["templates"], queryFn: () => api.listTemplates() });
  const templateNames = useMemo(
    () => new Map(templates.data?.templates.map((t) => [t.id, t.name]) ?? []),
    [templates.data],
  );
  const rows = runs.data?.runs ?? [];

  return (
    <div className="flex flex-col bg-white">
      <PageHeader title="Run history" description="Every PDF generated from the dashboard or the API." />
      <Table>
        <TableHeader>
          <tr>
            <TableHead className="min-w-[200px]">Template</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="min-w-[160px]">Output</TableHead>
            <TableHead className="min-w-[140px]">Created At</TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {runs.isLoading ? (
            <TableMessage colSpan={5}>
              <Spinner className="h-16 w-16" />
            </TableMessage>
          ) : runs.isError ? (
            <TableMessage colSpan={5}>
              <p className="text-sm text-red-600">Could not load runs.</p>
            </TableMessage>
          ) : rows.length === 0 ? (
            <TableMessage colSpan={5}>
              <History className="mb-4 h-12 w-12" />
              <p className="text-sm">No PDFs generated yet.</p>
            </TableMessage>
          ) : (
            rows.map((run) => {
              const name = templateNames.get(run.templateId);
              return (
                <TableRow key={run.id}>
                  <TableCell className="max-w-[340px]">
                    {name ? (
                      <Link
                        to={editorPath({ id: run.templateId, type: run.templateType })}
                        className="block truncate text-gray-700 hover:text-primary"
                      >
                        {name}
                      </Link>
                    ) : templates.isSuccess ? (
                      <p className="truncate text-gray-500">Deleted template</p>
                    ) : null}
                    <CopyId id={run.templateId} />
                  </TableCell>
                  <TableCell>
                    <TemplateTypeBadge type={run.templateType} />
                  </TableCell>
                  <TableCell>
                    <StatusPill status={run.status} />
                  </TableCell>
                  <TableCell className="max-w-[280px]">
                    {run.fileUrl ? (
                      <button
                        type="button"
                        onClick={() => void openAuthedFile(run.fileUrl!)}
                        className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-primary hover:opacity-90"
                      >
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Open PDF
                      </button>
                    ) : (
                      <p className="truncate text-xs text-gray-500" title={run.error}>
                        {run.error || run.output}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <p className="text-gray-700">{new Date(run.createdAt).toDateString()}</p>
                    <p className="mt-1 text-xs text-gray-500">{new Date(run.createdAt).toLocaleTimeString()}</p>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
