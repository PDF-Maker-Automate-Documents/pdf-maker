import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useAuthConfig() {
  return useQuery({
    queryKey: ["auth-config"],
    queryFn: () => api.authConfig(),
    staleTime: 60_000,
  });
}
