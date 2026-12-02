import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys.ts";
import { AI_SESSIONS_PAGE_SIZE } from "../constants/ai-assistant.constants.ts";
import { aiAssistantService } from "../services/ai-assistant.service.ts";

export function useAiSessionsQuery(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.ai.sessions({ limit: AI_SESSIONS_PAGE_SIZE }),
    queryFn: () =>
      aiAssistantService.listSessions({
        page: 1,
        limit: AI_SESSIONS_PAGE_SIZE,
      }),
    enabled,
    staleTime: 0,
    refetchOnMount: "always",
  });
}

export function useArchiveAiSessionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) =>
      aiAssistantService.archiveSession(sessionId),
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: [...queryKeys.ai.all, "sessions"],
      });
    },
  });
}
