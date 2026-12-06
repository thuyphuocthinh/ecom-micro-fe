import { api } from "@ecom/api";
import type {
  CreateReviewInput,
  CreateReviewResponse,
  OrderReviewStatusResponse,
} from "@ecom/types";

export const reviewService = {
  async getOrderReviewStatus(
    orderId: string,
    options?: { signal?: AbortSignal },
  ): Promise<OrderReviewStatusResponse> {
    const res = await api.get("/reviews/orders/{orderId}", {
      params: { orderId },
      signal: options?.signal,
    });
    return res.data;
  },

  async createReview(input: CreateReviewInput): Promise<CreateReviewResponse> {
    const res = await api.post("/reviews", {
      body: input,
    });
    return res.data;
  },
};
