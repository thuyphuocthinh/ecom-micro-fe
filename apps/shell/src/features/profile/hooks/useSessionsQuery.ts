import { useQuery } from "@tanstack/react-query";
import type { SessionDto } from "@ecom/api";
import { useAuth } from "@/features/auth";
import { authService } from "@/services/auth.service.ts";
import { queryKeys } from "@/constants/queryKeys.ts";

export function useSessionsQuery() {
  const { status } = useAuth();

  return useQuery<SessionDto[]>({
    queryKey: queryKeys.user.sessions(),
    queryFn: async () => {
      const res = await authService.listSessions();
      return res.data ?? [];
    },
    enabled: status === "signedIn",
    staleTime: 30_000,
  });
}
