import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys.ts";
import { useHasSession } from "@/features/auth/hooks/useHasSession.ts";
import { catalogService, type ApiProduct } from "@/services/catalog.service.ts";
import { useGuestRecentlyViewedIds } from "./useGuestRecentlyViewedIds.ts";

export function useRecentlyViewedHomeQuery(limit = 8) {
  const isSignedIn = useHasSession();
  const guestIds = useGuestRecentlyViewedIds(limit);

  return useQuery<ApiProduct[], Error>({
    queryKey: isSignedIn
      ? queryKeys.catalog.recentlyViewed("user", limit)
      : queryKeys.catalog.recentlyViewed("guest", guestIds.join(",")),
    queryFn: ({ signal }) =>
      isSignedIn
        ? catalogService.getRecentlyViewed(limit, { signal })
        : catalogService.getProductsByIds(guestIds, { signal }),
    enabled: isSignedIn || guestIds.length > 0,
    staleTime: 30_000,
  });
}
