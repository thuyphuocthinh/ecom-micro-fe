import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys.ts";
import { AI_SESSIONS_PAGE_SIZE } from "../constants/ai-assistant.constants.ts";
import { aiAssistantService } from "../services/ai-assistant.service.ts";

export function useAiSessionsQuery(params: { enabled: boolean; q?: string }) {
  const q = params.q?.trim() || undefined;
  return useInfiniteQuery({
    queryKey: queryKeys.ai.sessions({ limit: AI_SESSIONS_PAGE_SIZE, q }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      aiAssistantService.listSessions({
        page: pageParam,
        limit: AI_SESSIONS_PAGE_SIZE,
        q,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.meta?.hasMore ? (lastPage.meta.page ?? 1) + 1 : undefined,
    enabled: params.enabled,
    staleTime: 0,
    refetchOnMount: "always",
  });
}

export function useRenameAiSessionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId, title }: { sessionId: string; title: string }) =>
      aiAssistantService.renameSession(sessionId, title),
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.ai.sessionLists(),
      });
    },
  });
}

export function useArchiveAiSessionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) =>
      aiAssistantService.archiveSession(sessionId),
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.ai.sessionLists(),
      });
    },
  });
}
