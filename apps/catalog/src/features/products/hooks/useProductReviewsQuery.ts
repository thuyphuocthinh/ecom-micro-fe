import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import type { ProductReviewsResponse, ReviewSortOption } from "@ecom/types";
import { queryKeys } from "@/constants/queryKeys.ts";
import { reviewService } from "@/services/review.service.ts";

export interface UseProductReviewsOptions {
  productId: string | undefined;
  rating?: number;
  sort?: ReviewSortOption;
  limit?: number;
}

export function useProductReviewsQuery({
  productId,
  rating,
  sort = "newest",
  limit = 5,
}: UseProductReviewsOptions) {
  return useInfiniteQuery<ProductReviewsResponse, Error>({
    queryKey: queryKeys.reviews.product(productId, { rating, sort, limit }),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => {
      if (!productId) throw new Error("Missing product ID");
      return reviewService.getProductReviews(
        productId,
        {
          rating,
          sort,
          cursor: typeof pageParam === "string" ? pageParam : undefined,
          limit,
        },
        { signal },
      );
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta.hasMore
        ? (lastPage.meta.nextCursor ?? undefined)
        : undefined,
    enabled: Boolean(productId),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
