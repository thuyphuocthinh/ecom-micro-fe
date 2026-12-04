import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { categoryService } from "@/services/category.service.ts";
import { queryKeys } from "@/constants/queryKeys.ts";
import type { Category, CategoryFacet } from "@/types";
import {
  buildCategoryNameMap,
  findCategoryByParam,
} from "../utils/category-lookup.ts";

/** Ten minutes: categories hardly ever change. */
export const CATEGORIES_STALE_MS = 1000 * 60 * 10;

export function useCategoriesQuery(parentId?: string) {
  return useQuery<Category[], Error>({
    queryKey: queryKeys.categories.list(parentId),
    queryFn: async () => {
      const res = await categoryService.getCategories(parentId);
      return res.data ?? [];
    },
    staleTime: CATEGORIES_STALE_MS,
  });
}

export function useCategoryDetailQuery(
  categoryId?: string,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;

  return useQuery<Category | null, Error>({
    queryKey: queryKeys.categories.detail(categoryId),
    queryFn: async () => {
      if (!categoryId) return null;
      const res = await categoryService.getCategoryById(categoryId);
      return res.data ?? null;
    },
    enabled: Boolean(categoryId) && enabled,
    staleTime: CATEGORIES_STALE_MS,
    retry: false,
  });
}

export interface UseResolvedCategoryOptions {
  facets?: readonly CategoryFacet[];
  skipDetailLookup?: boolean;
}

/**
 * Resolves a category identifier (root or child) and returns a shared `categoryNames` lookup map.
 * Fetches `/catalog/categories/:id` only after confirming root categories do not match.
 */
export function useResolvedCategory(
  categoryParam?: string,
  options: UseResolvedCategoryOptions = {},
) {
  const { facets = [], skipDetailLookup = false } = options;
  const trimmedParam = categoryParam?.trim() || undefined;

  const { data: categories = [], isSuccess: isCategoriesLoaded } =
    useCategoriesQuery();

  const matchedRoot = useMemo(
    () => findCategoryByParam(categories, trimmedParam),
    [categories, trimmedParam],
  );

  const shouldFetchDetail =
    Boolean(trimmedParam) &&
    !skipDetailLookup &&
    isCategoriesLoaded &&
    !matchedRoot;

  const { data: detailCategory = null } = useCategoryDetailQuery(trimmedParam, {
    enabled: shouldFetchDetail,
  });

  const resolvedCategory = matchedRoot ?? detailCategory;

  const categoryNames = useMemo(
    () => buildCategoryNameMap(categories, facets, [detailCategory]),
    [categories, facets, detailCategory],
  );

  const resolvedCategoryId = resolvedCategory?.id ?? trimmedParam;
  const activeCategoryName =
    resolvedCategory?.name ??
    (resolvedCategoryId ? categoryNames[resolvedCategoryId] : undefined);

  return {
    categories,
    category: resolvedCategory,
    resolvedCategoryId,
    activeCategoryName,
    categoryNames,
  };
}
