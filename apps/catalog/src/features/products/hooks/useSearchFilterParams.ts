import { useMemo, useCallback } from "react";
import { useSearchParams } from "react-router";
import { formatPriceRangeLabel } from "../utils/product-format.ts";
import type { ProductFilterParams, ProductSortOption } from "@/types";

function parsePriceParam(raw: string | null): number | undefined {
  if (!raw?.trim()) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function parseMinRatingParam(raw: string | null): number | undefined {
  if (!raw?.trim()) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 1 && parsed <= 5
    ? parsed
    : undefined;
}

function setOrDeleteParam(
  params: URLSearchParams,
  key: string,
  value: string | false | undefined,
) {
  if (value) params.set(key, value);
  else params.delete(key);
}

export function useSearchFilterParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const currentQ = searchParams.get("q") || "";
  const currentCategory = searchParams.get("category") || "";
  const currentMinPrice = parsePriceParam(searchParams.get("minPrice"));
  const currentMaxPrice = parsePriceParam(searchParams.get("maxPrice"));
  const currentInStock = searchParams.get("inStock") === "true";
  const currentOnSale = searchParams.get("onSale") === "true";
  const currentMinRating = parseMinRatingParam(searchParams.get("minRating"));
  const currentSort =
    (searchParams.get("sort") as ProductSortOption) || "newest";

  const trimmedQ = currentQ.trim() || undefined;

  const facetFilters = useMemo<ProductFilterParams>(
    () => ({
      search: trimmedQ,
      minPrice: currentMinPrice,
      maxPrice: currentMaxPrice,
      inStock: currentInStock ? "true" : undefined,
      onSale: currentOnSale ? "true" : undefined,
      minRating: currentMinRating,
    }),
    [
      trimmedQ,
      currentMinPrice,
      currentMaxPrice,
      currentInStock,
      currentOnSale,
      currentMinRating,
    ],
  );

  const hasActiveFilters = Boolean(
    trimmedQ ||
    currentCategory ||
    currentMinPrice !== undefined ||
    currentMaxPrice !== undefined ||
    currentInStock ||
    currentOnSale ||
    currentMinRating !== undefined,
  );

  const activeFiltersCount =
    Number(Boolean(currentCategory)) +
    Number(currentMinPrice !== undefined || currentMaxPrice !== undefined) +
    Number(currentInStock) +
    Number(currentOnSale) +
    Number(currentMinRating !== undefined);

  const priceChipLabel = formatPriceRangeLabel(
    currentMinPrice,
    currentMaxPrice,
  );

  const updateParams = useCallback(
    (mutator: (next: URLSearchParams) => void) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        mutator(next);
        return next;
      });
    },
    [setSearchParams],
  );

  const handleCategoryChange = useCallback(
    (categoryId: string | undefined) =>
      updateParams((next) => setOrDeleteParam(next, "category", categoryId)),
    [updateParams],
  );

  const handlePriceRangeChange = useCallback(
    (range: { minPrice?: number; maxPrice?: number }) =>
      updateParams((next) => {
        setOrDeleteParam(
          next,
          "minPrice",
          range.minPrice !== undefined ? String(range.minPrice) : undefined,
        );
        setOrDeleteParam(
          next,
          "maxPrice",
          range.maxPrice !== undefined ? String(range.maxPrice) : undefined,
        );
      }),
    [updateParams],
  );

  const handleInStockChange = useCallback(
    (inStock: boolean) =>
      updateParams((next) =>
        setOrDeleteParam(next, "inStock", inStock && "true"),
      ),
    [updateParams],
  );

  const handleOnSaleChange = useCallback(
    (onSale: boolean) =>
      updateParams((next) =>
        setOrDeleteParam(next, "onSale", onSale && "true"),
      ),
    [updateParams],
  );

  const handleMinRatingChange = useCallback(
    (minRating: number | undefined) =>
      updateParams((next) =>
        setOrDeleteParam(
          next,
          "minRating",
          minRating !== undefined ? String(minRating) : undefined,
        ),
      ),
    [updateParams],
  );

  const handleSortChange = useCallback(
    (sort: ProductSortOption) =>
      updateParams((next) =>
        setOrDeleteParam(next, "sort", sort === "newest" ? undefined : sort),
      ),
    [updateParams],
  );

  const handleClearAllFilters = useCallback(() => {
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  const handleRemoveQuery = useCallback(
    () =>
      updateParams((next) => {
        next.delete("q");
        if (next.get("sort") === "relevance") {
          next.delete("sort");
        }
      }),
    [updateParams],
  );

  return {
    currentQ,
    currentCategory,
    currentMinPrice,
    currentMaxPrice,
    currentInStock,
    currentOnSale,
    currentMinRating,
    currentSort,
    facetFilters,
    hasActiveFilters,
    activeFiltersCount,
    priceChipLabel,
    handleCategoryChange,
    handlePriceRangeChange,
    handleInStockChange,
    handleOnSaleChange,
    handleMinRatingChange,
    handleSortChange,
    handleClearAllFilters,
    handleRemoveQuery,
  };
}
