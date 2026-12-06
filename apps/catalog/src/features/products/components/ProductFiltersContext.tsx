import { createContext, useContext } from "react";
import type { CategoryFacet, ProductFilterParams } from "@/types";

export interface ProductFiltersContextValue {
  facets: CategoryFacet[];
  filters: ProductFilterParams;
  totalProductsCount?: number;
  onCategoryChange: (categoryId: string | undefined) => void;
  onPriceRangeChange: (range: { minPrice?: number; maxPrice?: number }) => void;
  onInStockChange: (inStock: boolean) => void;
  onOnSaleChange: (onSale: boolean) => void;
  onMinRatingChange?: (minRating: number | undefined) => void;
  onClearAll: () => void;
}

export const ProductFiltersContext =
  createContext<ProductFiltersContextValue | null>(null);

export function useProductFilters() {
  const ctx = useContext(ProductFiltersContext);
  if (!ctx) {
    throw new Error(
      "<ProductFilters.*> compound parts must be used within <ProductFilters>",
    );
  }
  return ctx;
}
