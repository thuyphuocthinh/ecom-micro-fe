import { api } from "@ecom/api";
import type { ProductSuggestResponse } from "@/features/search/types.ts";

export interface ApiProduct {
  id: string;
  categoryId?: string;
  name: string;
  description?: string | null;
  thumbnail?: string | null;
  minPrice: number | null;
  onSale: boolean;
  discountPercent?: number;
  skus?: Array<{
    id: string;
    price: number;
    /** The price before the discount, shown crossed out. */
    compareAtPrice?: number | null;
  }>;
}

export interface ApiCategory {
  id: string;
  name: string;
  description?: string | null;
}

export const catalogService = {
  async getBestsellers(limit = 8): Promise<ApiProduct[]> {
    const res = await api.get("/catalog/products", {
      query: { limit, sort: "newest" },
    });
    return (res.data ?? []) as ApiProduct[];
  },

  async getCategories(): Promise<ApiCategory[]> {
    const res = await api.get("/catalog/categories");
    return (res.data ?? []) as ApiCategory[];
  },

  async getSuggest(q: string, limit = 4): Promise<ProductSuggestResponse> {
    const res = await api.get("/catalog/products/suggest" as any, {
      query: { q, limit },
      silent: true,
    });
    return (res.data ?? {
      query: q,
      categories: [],
      products: [],
    }) as ProductSuggestResponse;
  },
};
