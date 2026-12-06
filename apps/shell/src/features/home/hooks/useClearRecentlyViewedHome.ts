import { useMutation, useQueryClient } from "@tanstack/react-query";
import { clearRecentlyViewedIds } from "@ecom/api";
import { queryKeys } from "@/constants/queryKeys.ts";
import { useHasSession } from "@/features/auth/hooks/useHasSession.ts";
import { catalogService } from "@/services/catalog.service.ts";

export function useClearRecentlyViewedHome() {
  const queryClient = useQueryClient();
  const isSignedIn = useHasSession();

  return useMutation({
    mutationFn: async () => {
      if (!isSignedIn) {
        clearRecentlyViewedIds();
        return;
      }
      await catalogService.clearRecentlyViewed();
    },
    onMutate: () => {
      if (isSignedIn) {
        queryClient.setQueriesData(
          { queryKey: queryKeys.catalog.recentlyViewed("user") },
          [],
        );
      }
    },
    onError: () => {
      if (isSignedIn) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.catalog.recentlyViewed("user"),
        });
      }
    },
  });
}
