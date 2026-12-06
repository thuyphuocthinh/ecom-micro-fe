import { useMutation, useQueryClient } from "@tanstack/react-query";
import { clearRecentlyViewedIds } from "@ecom/api";
import { queryKeys } from "@/constants/queryKeys.ts";
import { productService } from "@/services/product.service.ts";
import { useSessionSignedIn } from "./useSessionSignedIn.ts";

export function useClearRecentlyViewed() {
  const queryClient = useQueryClient();
  const isSignedIn = useSessionSignedIn();

  return useMutation({
    mutationFn: async () => {
      if (!isSignedIn) {
        clearRecentlyViewedIds();
        return;
      }
      await productService.clearRecentlyViewed();
    },
    onMutate: () => {
      if (isSignedIn) {
        queryClient.setQueriesData(
          { queryKey: queryKeys.products.recentlyViewed("user") },
          [],
        );
      }
    },
    onError: () => {
      if (isSignedIn) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.products.recentlyViewed("user"),
        });
      }
    },
  });
}
