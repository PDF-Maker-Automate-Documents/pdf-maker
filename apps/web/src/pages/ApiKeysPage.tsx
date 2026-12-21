import { FormEvent, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PublicApiKey } from "@pdf-maker/core";
import { Check, Copy, KeyRound, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PageHeader } from "@/components/PageHeader";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableMessage, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";

export function ApiKeysPage() {
  const queryClient = useQueryClient();
  const keys = useQuery({ queryKey: ["api-keys"], queryFn: () => api.listApiKeys() });
  const [name, setName] = useState("Default");
  const [raw, setRaw] = useState("");
  const [copied, setCopied] = useState(false);
  const [pendingRevoke, setPendingRevoke] = useState<PublicApiKey | null>(null);
  const create = useMutation({
    mutationFn: () => api.createApiKey(name),
    onSuccess: (result) => {
      setRaw(result.raw);
      setCopied(false);
      queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteApiKey(id),
    onSuccess: () => {
      setPendingRevoke(null);
      queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    },
  });
  const rows = keys.data?.keys ?? [];

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    create.mutate();
  }

  async function copyRaw() {
    await navigator.clipboard.writeText(raw);
    setCopied(true);
  }

  return (
    <div className="flex flex-col bg-white">
      <PageHeader
        title="API keys"
        description="Use a key as a Bearer token to call the PDF Maker API."
        actions={
          <form className="flex w-full gap-2 md:w-auto" onSubmit={onSubmit}>
            <Input
              className="md:w-[260px]"
              placeholder="Key name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Button type="submit" disabled={create.isPending} className="md:w-[160px]">
              <Plus className="h-4 w-4" />
              Create key
            </Button>
          </form>
        }
      />

      {raw && (
        <div className="mx-4 mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4 md:mx-6">
          <p className="text-xs font-semibold text-gray-700">Copy this key now. It will not be shown again.</p>
          <div className="mt-3 flex items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded-md border bg-white px-3 py-2 text-xs text-gray-700">{raw}</code>
            <Button type="button" size="sm" variant="outline" onClick={copyRaw}>
              {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      )}

      <Table>
        <TableHeader>
          <tr>
            <TableHead className="min-w-[200px]">Name</TableHead>
            <TableHead>Key</TableHead>
            <TableHead className="min-w-[140px]">Last used</TableHead>
            <TableHead className="min-w-[140px]">Created At</TableHead>
            <TableHead />
          </tr>
        </TableHeader>
        <TableBody>
          {keys.isLoading ? (
            <TableMessage colSpan={5}>
              <Spinner className="h-16 w-16" />
            </TableMessage>
          ) : rows.length === 0 ? (
            <TableMessage colSpan={5}>
              <KeyRound className="mb-4 h-12 w-12" />
              <p className="text-sm">No API keys yet.</p>
            </TableMessage>
          ) : (
            rows.map((key) => (
              <TableRow key={key.id}>
                <TableCell className="text-gray-700">{key.name}</TableCell>
                <TableCell>
                  <code className="rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-600">{key.prefix}…</code>
                </TableCell>
                <TableCell className="text-gray-700">
                  {key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleString() : <span className="text-gray-400">Never</span>}
                </TableCell>
                <TableCell>
                  <p className="text-gray-700">{new Date(key.createdAt).toDateString()}</p>
                  <p className="mt-1 text-xs text-gray-500">{new Date(key.createdAt).toLocaleTimeString()}</p>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end pr-4">
                    <button
                      type="button"
                      onClick={() => setPendingRevoke(key)}
                      className="flex items-center rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-500 hover:opacity-90"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Revoke
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <ConfirmDialog
        open={Boolean(pendingRevoke)}
        onOpenChange={(open) => !open && setPendingRevoke(null)}
        title="Revoke API key?"
        description={
          <>
            Requests using <span className="font-semibold">{pendingRevoke?.name}</span> will stop working immediately.
          </>
        }
        confirmLabel="Revoke"
        pending={remove.isPending}
        onConfirm={() => pendingRevoke && remove.mutate(pendingRevoke.id)}
      />
    </div>
  );
}
