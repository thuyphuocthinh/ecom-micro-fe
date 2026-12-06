import { useQuery } from "@tanstack/react-query";
import { RECENTLY_VIEWED_MAX_ITEMS } from "@ecom/api";
import { queryKeys } from "@/constants/queryKeys.ts";
import { productService } from "@/services/product.service.ts";
import type { Product } from "@/types";
import { useGuestRecentlyViewedIds } from "./useGuestRecentlyViewedIds.ts";
import { useSessionSignedIn } from "./useSessionSignedIn.ts";

export interface UseRecentlyViewedOptions {
  currentProductId?: string;
  limit?: number;
}

export function useRecentlyViewedQuery({
  currentProductId,
  limit = 8,
}: UseRecentlyViewedOptions = {}) {
  const isSignedIn = useSessionSignedIn();
  const guestIds = useGuestRecentlyViewedIds(currentProductId, limit);
  const userFetchLimit = currentProductId
    ? Math.min(limit + 1, RECENTLY_VIEWED_MAX_ITEMS)
    : limit;

  return useQuery<Product[], Error>({
    queryKey: isSignedIn
      ? queryKeys.products.recentlyViewed("user", userFetchLimit)
      : queryKeys.products.recentlyViewed("guest", guestIds.join(",")),
    queryFn: async ({ signal }) => {
      const items = isSignedIn
        ? await productService.getRecentlyViewed(userFetchLimit, { signal })
        : await productService.getProductsByIds(guestIds, { signal });
      return items.filter((p) => p.id !== currentProductId).slice(0, limit);
    },
    enabled: isSignedIn || guestIds.length > 0,
    staleTime: 30_000,
  });
}
