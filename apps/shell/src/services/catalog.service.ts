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

  async getProductsByIds(
    ids: readonly string[],
    options?: { signal?: AbortSignal },
  ): Promise<ApiProduct[]> {
    if (ids.length === 0) return [];
    const res = await api.get("/catalog/products", {
      query: { ids: [...ids], limit: ids.length },
      signal: options?.signal,
    });
    return (res.data ?? []) as ApiProduct[];
  },

  async getRecentlyViewed(
    limit = 8,
    options?: { signal?: AbortSignal },
  ): Promise<ApiProduct[]> {
    const res = await api.get("/catalog/recently-viewed", {
      query: { limit },
      signal: options?.signal,
      silent: true,
    });
    return (res.data ?? []) as ApiProduct[];
  },

  async syncRecentlyViewed(productIds: readonly string[]): Promise<void> {
    if (productIds.length === 0) return;
    await api.post("/catalog/recently-viewed/sync", {
      body: { productIds: [...productIds] },
      silent: true,
    });
  },

  async clearRecentlyViewed(): Promise<void> {
    await api.delete("/catalog/recently-viewed", {
      silent: true,
    });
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
