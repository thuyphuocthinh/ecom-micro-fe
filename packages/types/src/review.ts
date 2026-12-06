export type ReviewSortOption = "newest" | "rating_desc" | "rating_asc";

export interface RatingBreakdown {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
}

export interface ProductReviewSummary {
  ratingAvg: number;
  reviewCount: number;
  breakdown: RatingBreakdown;
}

export interface ProductReviewItem {
  id: string;
  productId: string;
  authorName: string;
  variantLabel: string | null;
  rating: number;
  comment: string | null;
  verifiedPurchase: true;
  createdAt: string;
}

export interface ProductReviewsResponse {
  summary: ProductReviewSummary;
  items: ProductReviewItem[];
  meta: {
    hasMore: boolean;
    nextCursor: string | null;
  };
}

export interface CreateReviewInput {
  orderId: string;
  skuId: string;
  rating: number;
  comment?: string;
}

export interface CreateReviewResponse {
  review: ProductReviewItem;
  ratingAvg: number;
  reviewCount: number;
}

export interface OrderItemReviewStatus {
  skuId: string;
  reviewed: boolean;
  review: ProductReviewItem | null;
}

export interface OrderReviewStatusResponse {
  orderId: string;
  orderStatus: string;
  items: OrderItemReviewStatus[];
}
