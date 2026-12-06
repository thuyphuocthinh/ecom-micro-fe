import { queryKeys as sharedKeys } from "@ecom/api";
import type { ProductFilterParams } from "@/types";

/**
 * Centralized Query Key Factory for Catalog.
 * Kế thừa và đồng bộ với queryKeys của @ecom/api.
 */
export const queryKeys = {
  ...sharedKeys,
  products: {
    ...sharedKeys.products,
    list: (filters: ProductFilterParams = {}) =>
      sharedKeys.products.list(filters),
    facets: (filters: ProductFilterParams = {}) =>
      sharedKeys.products.facets(filters),
    related: sharedKeys.products.related,
  },
  categories: sharedKeys.categories,
  reviews: sharedKeys.reviews,
} as const;
