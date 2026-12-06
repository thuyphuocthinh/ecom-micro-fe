import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { recordRecentlyViewedId } from "@ecom/api";
import { queryKeys } from "@/constants/queryKeys.ts";
import { productService } from "@/services/product.service.ts";
import { useSessionSignedIn } from "./useSessionSignedIn.ts";

export function useRecordProductView(productId: string | undefined): void {
  const queryClient = useQueryClient();
  const isSignedIn = useSessionSignedIn();

  useEffect(() => {
    if (!productId) return;

    if (!isSignedIn) {
      recordRecentlyViewedId(productId);
      return;
    }

    void productService
      .recordRecentlyViewed(productId)
      .then(() =>
        queryClient.invalidateQueries({
          queryKey: queryKeys.products.recentlyViewed("user"),
        }),
      )
      .catch(() => {
        // Non-blocking history tracking
      });
  }, [productId, isSignedIn, queryClient]);
}
