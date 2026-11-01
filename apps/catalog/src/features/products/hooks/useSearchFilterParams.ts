import { useMemo, useCallback } from "react";
import { useSearchParams } from "react-router";
import { formatVnd } from "../utils/product-format.ts";
import type {
  Category,
  CategoryFacet,
  ProductFilterParams,
  ProductSortOption,
} from "@/types";

export interface UseSearchFilterParamsOptions {
  categories?: Category[];
  facets?: CategoryFacet[];
}

export function useSearchFilterParams(
  options: UseSearchFilterParamsOptions = {},
) {
  const { categories = [], facets = [] } = options;
  const [searchParams, setSearchParams] = useSearchParams();

  // Read search params
  const currentQ = searchParams.get("q") || "";
  const currentCategory = searchParams.get("category") || "";
  const currentMinPrice = searchParams.get("minPrice")
    ? Number(searchParams.get("minPrice"))
    : undefined;
  const currentMaxPrice = searchParams.get("maxPrice")
    ? Number(searchParams.get("maxPrice"))
    : undefined;
  const currentInStock = searchParams.get("inStock") === "true";
  const currentOnSale = searchParams.get("onSale") === "true";
  const currentSort =
    (searchParams.get("sort") as ProductSortOption) || "newest";

  // Category ID to Name mapping
  const categoryNames = useMemo(() => {
    const map: Record<string, string> = {};
    for (const cat of categories) {
      map[cat.id] = cat.name;
    }
    return map;
  }, [categories]);

  // Resolve category param (supports both categoryId and categoryName fallback)
  const resolvedCategoryId = useMemo(() => {
    if (!currentCategory) return undefined;
    const byId = categories.find((c) => c.id === currentCategory);
    if (byId) return byId.id;
    const byName = categories.find(
      (c) => c.name.toLowerCase() === currentCategory.toLowerCase(),
    );
    if (byName) return byName.id;
    return currentCategory;
  }, [currentCategory, categories]);

  // Current category name for title & chips
  const activeCategoryName = useMemo(() => {
    if (!currentCategory) return undefined;
    return (
      categoryNames[currentCategory] ||
      facets.find((f) => f.categoryId === currentCategory)?.name
    );
  }, [currentCategory, categoryNames, facets]);

  // Filter parameters for TanStack Query
  const filters = useMemo<ProductFilterParams>(
    () => ({
      search: currentQ.trim() || undefined,
      categoryId: resolvedCategoryId,
      minPrice: currentMinPrice,
      maxPrice: currentMaxPrice,
      inStock: currentInStock ? "true" : undefined,
      onSale: currentOnSale ? "true" : undefined,
      sort: currentSort,
    }),
    [
      currentQ,
      resolvedCategoryId,
      currentMinPrice,
      currentMaxPrice,
      currentInStock,
      currentOnSale,
      currentSort,
    ],
  );

  // Filter parameters for Facets Query (facets across all categories)
  const facetFilters = useMemo<ProductFilterParams>(
    () => ({
      search: currentQ.trim() || undefined,
      minPrice: currentMinPrice,
      maxPrice: currentMaxPrice,
      inStock: currentInStock ? "true" : undefined,
      onSale: currentOnSale ? "true" : undefined,
    }),
    [currentQ, currentMinPrice, currentMaxPrice, currentInStock, currentOnSale],
  );

  // Active filters detection
  const hasActiveFilters = Boolean(
    currentQ.trim() ||
    currentCategory ||
    currentMinPrice !== undefined ||
    currentMaxPrice !== undefined ||
    currentInStock ||
    currentOnSale,
  );

  // Active filters count for mobile badge
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (currentCategory) count++;
    if (currentMinPrice !== undefined || currentMaxPrice !== undefined) count++;
    if (currentInStock) count++;
    if (currentOnSale) count++;
    return count;
  }, [
    currentCategory,
    currentMinPrice,
    currentMaxPrice,
    currentInStock,
    currentOnSale,
  ]);

  // Price Chip Label
  const priceChipLabel = useMemo(() => {
    if (currentMinPrice === undefined && currentMaxPrice === undefined) {
      return null;
    }
    if (currentMinPrice !== undefined && currentMaxPrice !== undefined) {
      return `${formatVnd(currentMinPrice)} – ${formatVnd(currentMaxPrice)}`;
    }
    if (currentMinPrice !== undefined) {
      return `Từ ${formatVnd(currentMinPrice)}`;
    }
    if (currentMaxPrice !== undefined) {
      return `Dưới ${formatVnd(currentMaxPrice)}`;
    }
    return null;
  }, [currentMinPrice, currentMaxPrice]);

  // Handlers for URL Params updates
  const handleCategoryChange = useCallback(
    (categoryId: string | undefined) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (categoryId) next.set("category", categoryId);
        else next.delete("category");
        return next;
      });
    },
    [setSearchParams],
  );

  const handlePriceRangeChange = useCallback(
    (range: { minPrice?: number; maxPrice?: number }) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (range.minPrice !== undefined) {
          next.set("minPrice", String(range.minPrice));
        } else {
          next.delete("minPrice");
        }
        if (range.maxPrice !== undefined) {
          next.set("maxPrice", String(range.maxPrice));
        } else {
          next.delete("maxPrice");
        }
        return next;
      });
    },
    [setSearchParams],
  );

  const handleInStockChange = useCallback(
    (inStock: boolean) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (inStock) next.set("inStock", "true");
        else next.delete("inStock");
        return next;
      });
    },
    [setSearchParams],
  );

  const handleOnSaleChange = useCallback(
    (onSale: boolean) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (onSale) next.set("onSale", "true");
        else next.delete("onSale");
        return next;
      });
    },
    [setSearchParams],
  );

  const handleSortChange = useCallback(
    (sort: ProductSortOption) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (sort === "newest") next.delete("sort");
        else next.set("sort", sort);
        return next;
      });
    },
    [setSearchParams],
  );

  const handleClearAllFilters = useCallback(() => {
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  const handleRemoveQuery = useCallback(() => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("q");
      return next;
    });
  }, [setSearchParams]);

  return {
    currentQ,
    currentCategory,
    currentMinPrice,
    currentMaxPrice,
    currentInStock,
    currentOnSale,
    currentSort,
    resolvedCategoryId,
    activeCategoryName,
    categoryNames,
    filters,
    facetFilters,
    hasActiveFilters,
    activeFiltersCount,
    priceChipLabel,
    handleCategoryChange,
    handlePriceRangeChange,
    handleInStockChange,
    handleOnSaleChange,
    handleSortChange,
    handleClearAllFilters,
    handleRemoveQuery,
  };
}
