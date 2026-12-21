import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Template } from "@pdf-maker/core";
import { Ellipsis, History, Pencil, Search, SearchX, Sparkles, Trash2, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CopyId } from "@/components/CopyId";
import { PaginationBar } from "@/components/PaginationBar";
import { Spinner } from "@/components/Spinner";
import { TemplateTypeBadge } from "@/components/TemplateTypeBadge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableMessage, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { editorPath } from "@/lib/templates";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

const PAGE_SIZE = 10;

export function TemplatesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<Template | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim());
  const query = useMemo(() => {
    const params = new URLSearchParams({
      limit: String(PAGE_SIZE),
      offset: String(page * PAGE_SIZE),
    });
    if (debouncedSearch) params.set("q", debouncedSearch);
    return params.toString();
  }, [debouncedSearch, page]);
  const templates = useQuery({
    queryKey: ["templates", query],
    queryFn: () => api.listTemplates(query),
    placeholderData: (previous) => previous,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteTemplate(id),
    onSuccess: () => {
      setPendingDelete(null);
      queryClient.invalidateQueries({ queryKey: ["templates"] });
    },
  });

  const rows = templates.data?.templates ?? [];
  const total = templates.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch]);

  useEffect(() => {
    if (!templates.data) return;
    if (page !== currentPage) setPage(currentPage);
  }, [currentPage, page, templates.data]);

  if (templates.isSuccess && !debouncedSearch && total === 0) return <EmptyTemplates />;

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="my-4 flex shrink-0 flex-col items-center gap-3 px-4 text-gray-600 sm:my-6 md:h-10 md:flex-row">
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

      <div className="min-h-0 flex-1 overflow-auto">
        <Table wrapperClassName="overflow-visible">
          <TableHeader>
            <tr>
              <TableHead className="min-w-[200px]">Templates</TableHead>
              <TableHead className="min-w-[100px]">Type</TableHead>
              <TableHead className="min-w-[140px]">Created At</TableHead>
              <TableHead />
            </tr>
          </TableHeader>
          <TableBody>
            {templates.isLoading && !templates.data ? (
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
                      <RowMenu templateId={template.id} onDelete={() => setPendingDelete(template)} />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {total > 0 && (
        <PaginationBar page={currentPage} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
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

function RowMenu({ templateId, onDelete }: { templateId: string; onDelete: () => void }) {
  const navigate = useNavigate();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    function handle(event: MouseEvent) {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      close();
    }
    function handleReposition() {
      close();
    }
    document.addEventListener("mousedown", handle);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handle);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [close, open]);

  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const menuWidth = 168;
    const menuHeight = 88;
    const openUp = rect.bottom + menuHeight + 8 > window.innerHeight;
    setPosition({
      top: openUp ? rect.top - menuHeight - 4 : rect.bottom + 4,
      left: Math.max(8, rect.right - menuWidth),
    });
    setOpen(true);
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="More actions"
        onClick={toggle}
        className="flex items-center rounded-md border border-gray-300 bg-white p-1.5 text-gray-600 hover:border-gray-400"
      >
        {open ? <X className="h-4 w-4" /> : <Ellipsis className="h-4 w-4" />}
      </button>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            className="fixed z-[200] w-[168px] rounded-md border bg-white p-2 shadow-lg"
            style={{ top: position.top, left: position.left }}
          >
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate(`/runs?templateId=${encodeURIComponent(templateId)}`);
              }}
              className="flex w-full items-center px-1 py-2 text-xs font-medium text-gray-700 hover:opacity-85"
            >
              <History className="mr-3 h-4 w-4" />
              Run history
            </button>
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
          </div>,
          document.body,
        )}
    </>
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
