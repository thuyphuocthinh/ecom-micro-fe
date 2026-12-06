import { api, type ApiResult, type RequestOptions } from "@ecom/api";
import type { CategoryFacet, Product, ProductFilterParams } from "@/types";

export interface ProductRequestOptions {
  signal?: AbortSignal;
}

type ProductsQuery = NonNullable<
  RequestOptions<"/catalog/products", "get">["query"]
>;
type ProductFacetsQuery = NonNullable<
  RequestOptions<"/catalog/products/facets", "get">["query"]
>;

type CommonFilterQuery = Pick<
  ProductsQuery,
  "search" | "minPrice" | "maxPrice" | "inStock" | "onSale" | "minRating"
>;

function isValidPrice(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isValidMinRating(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 1 &&
    value <= 5
  );
}

function isFlagEnabled(value: boolean | "true" | undefined): boolean {
  return value === true || value === "true";
}

function buildCommonFilterQuery(
  params: ProductFilterParams,
): CommonFilterQuery {
  const query: CommonFilterQuery = {};
  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) query.search = trimmedSearch;
  if (isValidPrice(params.minPrice)) query.minPrice = params.minPrice;
  if (isValidPrice(params.maxPrice)) query.maxPrice = params.maxPrice;
  if (isFlagEnabled(params.inStock)) query.inStock = "true";
  if (isFlagEnabled(params.onSale)) query.onSale = "true";
  if (isValidMinRating(params.minRating)) query.minRating = params.minRating;
  return query;
}

function buildProductsQuery(params: ProductFilterParams): ProductsQuery {
  const query: ProductsQuery = buildCommonFilterQuery(params);
  if (params.ids && params.ids.length > 0) {
    const normalizedIds = Array.from(
      new Set(params.ids.map((id) => id.trim()).filter(Boolean)),
    );
    if (normalizedIds.length > 0) query.ids = normalizedIds;
  }
  if (params.categoryId) query.categoryId = params.categoryId;
  if (params.sort) query.sort = params.sort;
  if (params.cursor) query.cursor = params.cursor;
  if (isPositiveInt(params.page)) query.page = params.page;
  if (isPositiveInt(params.limit)) query.limit = params.limit;
  return query;
}

function buildFacetsQuery(
  params: ProductFilterParams,
  parentId?: string,
): ProductFacetsQuery {
  const query: ProductFacetsQuery = buildCommonFilterQuery(params);
  if (parentId) query.parentId = parentId;
  return query;
}

export const productService = {
  getProducts(
    params: ProductFilterParams = {},
    options?: ProductRequestOptions,
  ): Promise<ApiResult<Product[]>> {
    return api.get("/catalog/products", {
      query: buildProductsQuery(params),
      signal: options?.signal,
    }) as Promise<ApiResult<Product[]>>;
  },

  async getProductFacets(
    params: ProductFilterParams = {},
    parentId?: string,
    options?: ProductRequestOptions,
  ): Promise<CategoryFacet[]> {
    const res = await api.get("/catalog/products/facets", {
      query: buildFacetsQuery(params, parentId),
      signal: options?.signal,
    });
    return (res.data ?? []) as CategoryFacet[];
  },

  async getProductById(
    id: string,
    options?: ProductRequestOptions,
  ): Promise<Product> {
    const res = await api.get("/catalog/products/{identifier}", {
      params: { identifier: id },
      signal: options?.signal,
    });
    return res.data as Product;
  },

  async getProductsByIds(
    ids: readonly string[],
    options?: ProductRequestOptions,
  ): Promise<Product[]> {
    if (ids.length === 0) return [];
    const res = await this.getProducts(
      { ids: [...ids], limit: ids.length },
      options,
    );
    return res.data ?? [];
  },

  async getRecentlyViewed(
    limit = 8,
    options?: ProductRequestOptions,
  ): Promise<Product[]> {
    const res = await api.get("/catalog/recently-viewed", {
      query: { limit },
      signal: options?.signal,
      silent: true,
    });
    return (res.data ?? []) as Product[];
  },

  async recordRecentlyViewed(productId: string): Promise<void> {
    await api.post("/catalog/recently-viewed", {
      body: { productId },
      silent: true,
    });
  },

  async clearRecentlyViewed(): Promise<void> {
    await api.delete("/catalog/recently-viewed", {
      silent: true,
    });
  },
};
