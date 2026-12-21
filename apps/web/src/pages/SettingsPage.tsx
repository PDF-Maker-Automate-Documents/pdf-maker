import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Unplug } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { connectGoogle } from "@/lib/google";
import { toast } from "@/lib/toast";

export function SettingsPage() {
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const status = useQuery({ queryKey: ["google-status"], queryFn: () => api.googleStatus() });
  const disconnect = useMutation({
    mutationFn: () => api.disconnectGoogle(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["google-status"] });
      queryClient.invalidateQueries({ queryKey: ["me"] });
      toast.success("Google disconnected");
    },
  });

  useEffect(() => {
    const google = params.get("google");
    if (google === "connected") toast.success("Google account connected");
    if (google === "error") toast.error("Google connection failed");
    if (google) {
      params.delete("google");
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  const connected = Boolean(status.data?.connected);
  const oauthConnected = status.data?.mode === "oauth";

  return (
    <div className="bg-white pb-10">
      <PageHeader
        title="Settings"
        description="Connect Google so templates and PDF copies live in a real Drive account."
      />
      <div className="mx-4 max-w-3xl rounded-lg border px-6 py-4 shadow md:mx-6">
        <div className="flex items-center">
          <h2 className="font-bold text-gray-600">Google</h2>
          {status.data?.email && <span className="ml-auto text-xs text-gray-500">({status.data.email})</span>}
        </div>
        <hr className="-mx-6 my-4" />
        <p className="text-sm text-gray-500">
          PDF Maker copies Google Docs as the connected user, or as the Workspace user configured for domain-wide
          delegation. Copies use that account&apos;s Drive quota.
        </p>

        {status.isLoading ? (
          <div className="mt-4">
            <Spinner />
          </div>
        ) : connected ? (
          <div className="mt-4 flex items-center justify-between rounded-lg bg-blue-50 p-4">
            <div className="flex items-center text-sm text-green-700">
              <CheckCircle2 className="mr-3 h-5 w-5" />
              {status.data?.mode === "dwd" ? "Domain-wide delegation is active" : "Google account connected"}
            </div>
            {oauthConnected && (
              <Button variant="outline" onClick={() => disconnect.mutate()} disabled={disconnect.isPending}>
                <Unplug className="h-4 w-4" />
                Disconnect
              </Button>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {!status.data?.oauthConfigured && !status.data?.dwdConfigured && (
              <p className="text-xs text-amber-700">
                Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or configure domain-wide delegation, then restart the API.
              </p>
            )}
            <Button
              onClick={() => void connectGoogle(`${window.location.origin}/settings`)}
              disabled={!status.data?.oauthConfigured}
            >
              Connect Google
            </Button>
            <p className="text-xs text-gray-400">Grant Docs and Drive access on the Google consent screen.</p>
          </div>
        )}
      </div>
    </div>
  );
}
