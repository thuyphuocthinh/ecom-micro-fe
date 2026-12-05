import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { SessionDto } from "@ecom/api";
import { toast } from "sonner";
import { authService } from "@/services/auth.service.ts";
import { queryKeys } from "@/constants/queryKeys.ts";

export function useRevokeSessionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) => authService.revokeSession(sessionId),
    onSuccess: (_res, sessionId) => {
      queryClient.setQueryData<SessionDto[]>(
        queryKeys.user.sessions(),
        (prev) => prev?.filter((item) => item.id !== sessionId) ?? [],
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.user.sessions(),
      });
      toast.success("Đã đăng xuất khỏi thiết bị");
    },
  });
}

export function useRevokeOtherSessionsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authService.revokeOtherSessions(),
    onSuccess: () => {
      queryClient.setQueryData<SessionDto[]>(
        queryKeys.user.sessions(),
        (prev) => prev?.filter((item) => item.current) ?? [],
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.user.sessions(),
      });
      toast.success("Đã đăng xuất tất cả thiết bị khác");
    },
  });
}
