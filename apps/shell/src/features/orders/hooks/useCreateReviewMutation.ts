import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { CreateReviewInput, CreateReviewResponse } from "@ecom/types";
import { queryKeys } from "@/constants/queryKeys.ts";
import { reviewService } from "@/services/review.service.ts";

export function useCreateReviewMutation() {
  const queryClient = useQueryClient();

  return useMutation<CreateReviewResponse, Error, CreateReviewInput>({
    mutationFn: (input) => reviewService.createReview(input),
    onSuccess: (data, variables) => {
      toast.success("Cảm ơn bạn đã đánh giá sản phẩm!");
      void queryClient.invalidateQueries({
        queryKey: queryKeys.reviews.order(variables.orderId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.reviews.product(data.review.productId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.catalog.all,
      });
    },
  });
}
