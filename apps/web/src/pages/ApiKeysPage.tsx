import { FormEvent, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";

export function ApiKeysPage() {
  const queryClient = useQueryClient();
  const keys = useQuery({ queryKey: ["api-keys"], queryFn: () => api.listApiKeys() });
  const [name, setName] = useState("Default");
  const [raw, setRaw] = useState("");
  const create = useMutation({
    mutationFn: () => api.createApiKey(name),
    onSuccess: (result) => {
      setRaw(result.raw);
      queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteApiKey(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["api-keys"] }),
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    create.mutate();
  }

  return (
    <div className="space-y-6 p-8">
      <h1 className="text-2xl font-semibold">API keys</h1>
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Create a key</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="flex gap-2" onSubmit={onSubmit}>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
            <Button type="submit">Create</Button>
          </form>
          {raw && (
            <p className="mt-4 break-all rounded-md bg-slate-100 p-3 text-sm">
              Copy this key now. It will not be shown again: <strong>{raw}</strong>
            </p>
          )}
        </CardContent>
      </Card>
      <div className="space-y-2">
        {keys.data?.keys.map((key) => (
          <div key={key.id} className="flex items-center justify-between rounded-md border p-3">
            <div>
              <div className="font-medium">{key.name}</div>
              <div className="text-xs text-muted-foreground">{key.prefix}…</div>
            </div>
            <Button size="sm" variant="outline" onClick={() => remove.mutate(key.id)}>
              Revoke
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
