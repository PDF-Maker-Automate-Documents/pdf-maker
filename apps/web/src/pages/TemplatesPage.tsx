import { useCallback, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Template } from "@pdf-maker/core";
import { Ellipsis, Pencil, Search, SearchX, Sparkles, Trash2, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CopyId } from "@/components/CopyId";
import { Spinner } from "@/components/Spinner";
import { TemplateTypeBadge } from "@/components/TemplateTypeBadge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableMessage, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { editorPath } from "@/lib/templates";
import { useOutsideClick } from "@/lib/useOutsideClick";

const PAGE_SIZE = 10;

export function TemplatesPage() {
  const queryClient = useQueryClient();
  const templates = useQuery({ queryKey: ["templates"], queryFn: () => api.listTemplates() });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<Template | null>(null);
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteTemplate(id),
    onSuccess: () => {
      setPendingDelete(null);
      queryClient.invalidateQueries({ queryKey: ["templates"] });
    },
  });

  const all = templates.data?.templates ?? [];
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return all;
    return all.filter((t) => t.name.toLowerCase().includes(term) || t.id.toLowerCase().includes(term));
  }, [all, search]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const rows = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  if (templates.isSuccess && all.length === 0) return <EmptyTemplates />;

  return (
    <div className="flex flex-col bg-white">
      <div className="my-4 flex flex-col items-center gap-3 px-4 text-gray-600 sm:my-6 md:h-10 md:flex-row">
        <form
          className="h-10 w-full md:w-[500px]"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(0);
          }}
        >
          <div className="flex h-full overflow-hidden rounded-md border text-xs">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search by template name or ID"
              className="h-full w-full px-4 py-2 text-gray-700 outline-none"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
                className="px-2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              aria-label="Search"
              className="flex min-w-[40px] items-center justify-center bg-primary text-white hover:opacity-90"
            >
              <Search className="h-5 w-5" />
            </button>
          </div>
        </form>
        <Button asChild className="h-10 w-full md:ml-auto md:w-[210px]">
          <Link to="/templates/new">
            <Sparkles className="h-4 w-4" />
            Create Template
          </Link>
        </Button>
      </div>

      <Table>
        <TableHeader>
          <tr>
            <TableHead className="min-w-[200px]">Templates</TableHead>
            <TableHead className="min-w-[100px]">Type</TableHead>
            <TableHead className="min-w-[140px]">Created At</TableHead>
            <TableHead />
          </tr>
        </TableHeader>
        <TableBody>
          {templates.isLoading ? (
            <TableMessage colSpan={4}>
              <Spinner className="h-16 w-16" />
            </TableMessage>
          ) : templates.isError ? (
            <TableMessage colSpan={4}>
              <p className="text-sm text-red-600">Could not load templates.</p>
            </TableMessage>
          ) : rows.length === 0 ? (
            <TableMessage colSpan={4}>
              <SearchX className="mb-4 h-12 w-12" />
              <p className="text-sm">No templates match "{search}".</p>
            </TableMessage>
          ) : (
            rows.map((template) => (
              <TableRow key={template.id}>
                <TableCell className="max-w-[340px]">
                  <Link to={editorPath(template)} className="block truncate text-gray-700 hover:text-primary">
                    {template.name}
                  </Link>
                  <CopyId id={template.id} />
                </TableCell>
                <TableCell>
                  <TemplateTypeBadge type={template.type} />
                </TableCell>
                <TableCell>
                  <p className="text-gray-700">{new Date(template.createdAt).toDateString()}</p>
                  <p className="mt-1 text-xs text-gray-500">{new Date(template.createdAt).toLocaleTimeString()}</p>
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-3 pr-4">
                    <Link
                      to={editorPath(template)}
                      className="flex items-center rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-primary hover:opacity-90"
                    >
                      <Pencil className="mr-2 h-4 w-4" />
                      Edit
                    </Link>
                    <RowMenu onDelete={() => setPendingDelete(template)} />
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {filtered.length > 0 && (
        <div className="flex items-center justify-between border-t-2 px-5 py-3">
          <div className="flex">
            <button
              type="button"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
              className="mr-2 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-500 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= pageCount - 1}
              onClick={() => setPage(currentPage + 1)}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-500 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
          <p className="text-sm text-gray-500">
            Showing {currentPage * PAGE_SIZE + 1}-{Math.min((currentPage + 1) * PAGE_SIZE, filtered.length)} of{" "}
            {filtered.length}
          </p>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Delete template?"
        description={
          <>
            <span className="font-semibold">{pendingDelete?.name}</span> will be permanently deleted. This cannot be
            undone.
          </>
        }
        pending={remove.isPending}
        onConfirm={() => pendingDelete && remove.mutate(pendingDelete.id)}
      />
    </div>
  );
}

function RowMenu({ onDelete }: { onDelete: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useOutsideClick(ref, useCallback(() => setOpen(false), []), open);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="More actions"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center rounded-md border border-gray-300 bg-white p-1.5 text-gray-600 hover:border-gray-400"
      >
        {open ? <X className="h-4 w-4" /> : <Ellipsis className="h-4 w-4" />}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-[160px] rounded-md border bg-white p-2 shadow-lg">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
            className="flex w-full items-center px-1 py-2 text-xs font-medium text-red-500 hover:opacity-85"
          >
            <Trash2 className="mr-3 h-4 w-4" />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

function EmptyTemplates() {
  const navigate = useNavigate();
  return (
    <div className="flex w-full flex-col items-center px-4 pt-12 text-gray-600">
      <button
        type="button"
        onClick={() => navigate("/templates/new")}
        className="mt-6 w-full max-w-[400px] overflow-hidden rounded-md border-2 border-primary text-left hover:shadow-lg"
      >
        <div className="flex flex-col items-center px-6 pt-8">
          <img src="/logo.svg" alt="" className="mb-6 h-20 w-20" />
          <h1 className="mb-2 text-center text-2xl font-medium">Create your first template</h1>
          <p className="text-center text-xs">Design a WYSIWYG HTML template or connect a Google Doc, then generate PDFs from JSON.</p>
        </div>
        <div className="mt-6 flex items-center justify-center bg-primary px-6 py-3 text-sm text-white hover:opacity-90">
          <Sparkles className="mr-2 h-4 w-4" />
          Create Template
        </div>
      </button>
    </div>
  );
}
