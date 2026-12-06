export type ProductSortOption =
  "newest" | "price_asc" | "price_desc" | "rating_desc" | "relevance";

export interface Sku {
  id: string;
  productId?: string;
  code?: string;
  skuCode?: string;
  name?: string;
  price: number;
  originalPrice?: number | null;
  compareAtPrice?: number | null;
  discountPercent?: number;
  inStock?: boolean;
  stock?: number;
  attributes?: Record<string, unknown>;
}

export interface Product {
  id: string;
  categoryId: string;
  categoryName?: string | null;
  name: string;
  description?: string | null;
  thumbnail?: string | null;
  status: string;
  skus: Sku[];
  minPrice: number | null;
  onSale: boolean;
  discountPercent: number;
  inStock?: boolean;
  ratingAvg?: number;
  reviewCount?: number;
  rating?: number;
  reviewsCount?: number;
  specs?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface ProductFilterParams {
  search?: string;
  ids?: string[];
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean | "true";
  onSale?: boolean | "true";
  minRating?: number;
  sort?: ProductSortOption;
  cursor?: string;
  page?: number;
  limit?: number;
}
