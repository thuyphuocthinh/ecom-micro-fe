import { api } from "@ecom/api";
import type { ApiCategory, ApiProduct, ProductSuggestResponse } from "@/types";

export type { ApiCategory, ApiProduct, ProductSuggestResponse } from "@/types";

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
    const res = await api.get("/catalog/products/suggest", {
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
