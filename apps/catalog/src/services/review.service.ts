import { api } from "@ecom/api";
import type { ProductReviewsResponse, ReviewSortOption } from "@ecom/types";

export interface GetProductReviewsParams {
  rating?: number;
  sort?: ReviewSortOption;
  cursor?: string;
  limit?: number;
}

export const reviewService = {
  async getProductReviews(
    productId: string,
    params: GetProductReviewsParams = {},
    options?: { signal?: AbortSignal },
  ): Promise<ProductReviewsResponse> {
    const query: {
      rating?: number;
      sort?: ReviewSortOption;
      cursor?: string;
      limit?: number;
    } = {};

    if (params.rating !== undefined) query.rating = params.rating;
    if (params.sort) query.sort = params.sort;
    if (params.cursor) query.cursor = params.cursor;
    if (params.limit) query.limit = params.limit;

    const res = await api.get("/products/{productId}/reviews", {
      params: { productId },
      query,
      signal: options?.signal,
    });
    return res.data;
  },
};
