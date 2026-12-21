import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function RunsPage() {
  const runs = useQuery({ queryKey: ["runs"], queryFn: () => api.listRuns() });

  return (
    <div className="p-8">
      <h1 className="mb-6 text-2xl font-semibold">Runs</h1>
      <div className="overflow-hidden rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left">
            <tr>
              <th className="p-3">Status</th>
              <th className="p-3">Template</th>
              <th className="p-3">Output</th>
              <th className="p-3">Created</th>
            </tr>
          </thead>
          <tbody>
            {runs.data?.runs.map((run) => (
              <tr key={run.id} className="border-t">
                <td className="p-3">{run.status}</td>
                <td className="p-3">{run.templateId}</td>
                <td className="p-3">
                  {run.fileUrl ? (
                    <a className="underline" href={run.fileUrl} target="_blank" rel="noreferrer">
                      Open PDF
                    </a>
                  ) : (
                    run.error || "—"
                  )}
                </td>
                <td className="p-3">{new Date(run.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
