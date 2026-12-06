import { useQuery } from "@tanstack/react-query";
import type { OrderReviewStatusResponse } from "@ecom/types";
import { queryKeys } from "@/constants/queryKeys.ts";
import { reviewService } from "@/services/review.service.ts";

export function useOrderReviewStatusQuery(
  orderId: string | undefined,
  enabled: boolean,
) {
  return useQuery<OrderReviewStatusResponse, Error>({
    queryKey: queryKeys.reviews.order(orderId),
    queryFn: ({ signal }) => {
      if (!orderId) throw new Error("Missing order ID");
      return reviewService.getOrderReviewStatus(orderId, { signal });
    },
    enabled: Boolean(orderId) && enabled,
    staleTime: 30_000,
    retry: false,
  });
}
