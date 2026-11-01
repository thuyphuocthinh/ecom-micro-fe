import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ProductSuggestResponse } from "./types.ts";
import { queryKeys } from "@/constants/queryKeys.ts";
import { catalogService } from "@/services/catalog.service.ts";

export interface UseProductSuggestOptions {
  debounceMs?: number;
  limit?: number;
  enabled?: boolean;
}

export function useProductSuggest(
  query: string,
  options: UseProductSuggestOptions = {},
) {
  const { debounceMs = 150, limit = 4, enabled = true } = options;
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [query, debounceMs]);

  const trimmed = debouncedQuery.trim();
  const isEligible = enabled && trimmed.length >= 2;

  const { data, isLoading, isFetching, isError, error } =
    useQuery<ProductSuggestResponse>({
      queryKey: queryKeys.catalog.suggest(trimmed),
      queryFn: () => catalogService.getSuggest(trimmed, limit),
      enabled: isEligible,
      staleTime: 60_000,
      gcTime: 300_000,
      retry: false,
    });

  const suggestions: ProductSuggestResponse = data ?? {
    query: trimmed,
    categories: [],
    products: [],
  };

  const hasSuggestions =
    suggestions.categories.length > 0 || suggestions.products.length > 0;

  return {
    debouncedQuery,
    suggestions,
    hasSuggestions,
    isLoading: isEligible && (isLoading || isFetching),
    isError,
    error,
  };
}
