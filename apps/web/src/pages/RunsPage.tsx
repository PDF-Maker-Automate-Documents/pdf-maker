import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import type { RunStatus } from "@pdf-maker/core";
import { ExternalLink, History } from "lucide-react";
import { CopyId } from "@/components/CopyId";
import { PageHeader } from "@/components/PageHeader";
import { PaginationBar } from "@/components/PaginationBar";
import { Spinner } from "@/components/Spinner";
import { StatusPill } from "@/components/StatusPill";
import { TemplateFilterSelect } from "@/components/TemplateFilterSelect";
import { TemplateTypeBadge } from "@/components/TemplateTypeBadge";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableMessage, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { openAuthedFile } from "@/lib/files";
import { editorPath } from "@/lib/templates";

const PAGE_SIZE = 10;
const RUN_STATUSES: RunStatus[] = ["pending", "success", "failed"];

function isRunStatus(value: string | null): value is RunStatus {
  return value !== null && RUN_STATUSES.includes(value as RunStatus);
}

export function RunsPage() {
  const [params, setParams] = useSearchParams();
  const templateId = params.get("templateId") ?? "";
  const statusParam = params.get("status");
  const status = isRunStatus(statusParam) ? statusParam : "";
  const [page, setPage] = useState(0);

  const query = useMemo(() => {
    const search = new URLSearchParams({
      limit: String(PAGE_SIZE),
      offset: String(page * PAGE_SIZE),
    });
    if (templateId) search.set("templateId", templateId);
    if (status) search.set("status", status);
    return search.toString();
  }, [page, status, templateId]);

  const runs = useQuery({
    queryKey: ["runs", query],
    queryFn: () => api.listRuns(query),
    placeholderData: (previous) => previous,
  });

  const rows = runs.data?.runs ?? [];
  const total = runs.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const hasFilters = Boolean(templateId || status);
  const templateIds = useMemo(() => [...new Set(rows.map((run) => run.templateId))], [rows]);
  const templateQueries = useQueries({
    queries: templateIds.map((id) => ({
      queryKey: ["template", id],
      queryFn: () => api.getTemplate(id),
      retry: false,
    })),
  });
  const templateNames = useMemo(() => {
    const names = new Map<string, string>();
    templateQueries.forEach((result, index) => {
      const name = result.data?.template.name;
      if (name) names.set(templateIds[index], name);
    });
    return names;
  }, [templateIds, templateQueries]);
  const namesReady = templateQueries.every((result) => result.isFetched);

  useEffect(() => {
    setPage(0);
  }, [status, templateId]);

  useEffect(() => {
    if (!runs.data) return;
    if (page !== currentPage) setPage(currentPage);
  }, [currentPage, page, runs.data]);

  function updateFilters(next: { templateId?: string; status?: string }) {
    setPage(0);
    const nextParams = new URLSearchParams(params);
    const nextTemplateId = next.templateId ?? templateId;
    const nextStatus = next.status ?? status;
    if (nextTemplateId) nextParams.set("templateId", nextTemplateId);
    else nextParams.delete("templateId");
    if (nextStatus) nextParams.set("status", nextStatus);
    else nextParams.delete("status");
    setParams(nextParams, { replace: true });
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="shrink-0">
        <PageHeader title="Run history" description="Every PDF generated from the dashboard or the API." />
        <div className="flex flex-col gap-3 px-4 pb-4 md:flex-row md:items-center md:px-6">
          <TemplateFilterSelect
            className="md:w-[280px]"
            value={templateId}
            onChange={(nextTemplateId) => updateFilters({ templateId: nextTemplateId })}
          />
          <NativeSelect
            aria-label="Filter by status"
            className="md:w-[180px]"
            value={status}
            onChange={(event) => updateFilters({ status: event.target.value })}
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
          </NativeSelect>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setPage(0);
                setParams({}, { replace: true });
              }}
              className="h-10 rounded-md border border-gray-300 px-4 text-sm font-medium text-gray-500 hover:opacity-90"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <Table wrapperClassName="overflow-visible">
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
                <p className="text-sm">{hasFilters ? "No runs match these filters." : "No PDFs generated yet."}</p>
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
                      ) : namesReady ? (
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

      {total > 0 && (
        <PaginationBar page={currentPage} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
      )}
    </div>
  );
}
