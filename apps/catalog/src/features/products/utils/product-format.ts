import type { CategoryFacet } from "@/types";
import { sumFacetCounts } from "./category-lookup.ts";

export function formatVnd(amount: number | null | undefined): string {
  if (typeof amount !== "number" || isNaN(amount)) return "0 ₫";
  return (
    new Intl.NumberFormat("vi-VN", {
      maximumFractionDigits: 0,
    }).format(amount) + " ₫"
  );
}

export function formatProductPriceLabel(
  minPrice: number | null | undefined,
  skusCount = 1,
): string {
  if (typeof minPrice !== "number" || isNaN(minPrice)) return "Liên hệ";
  const formatted = formatVnd(minPrice);
  if (skusCount > 1) {
    return `từ ${formatted}`;
  }
  return formatted;
}

export function formatDiscountBadge(discountPercent: number): string {
  if (!discountPercent || discountPercent <= 0) return "";
  return `-${Math.round(discountPercent)}%`;
}

export function formatPriceRangeLabel(
  minPrice?: number,
  maxPrice?: number,
): string | null {
  if (minPrice !== undefined && maxPrice !== undefined) {
    return `${formatVnd(minPrice)} – ${formatVnd(maxPrice)}`;
  }
  if (minPrice !== undefined) return `Từ ${formatVnd(minPrice)}`;
  if (maxPrice !== undefined) return `Dưới ${formatVnd(maxPrice)}`;
  return null;
}

export interface ProductsTotalSummary {
  count: number;
  isEstimate: boolean;
}

export interface ResolveProductsTotalParams {
  metaTotal?: number;
  totalCapped?: boolean;
  facets: readonly CategoryFacet[];
  categoryId?: string;
  loadedCount: number;
  hasNextPage?: boolean;
}

/**
 * Resolves total product count from numbered page metadata first, then facets,
 * falling back to the loaded count (with `+` while more pages exist) in cursor mode.
 */
export function resolveProductsTotal({
  metaTotal,
  totalCapped,
  facets,
  categoryId,
  loadedCount,
  hasNextPage,
}: ResolveProductsTotalParams): ProductsTotalSummary {
  if (typeof metaTotal === "number") {
    return { count: metaTotal, isEstimate: Boolean(totalCapped) };
  }

  if (!categoryId && facets.length > 0) {
    return { count: sumFacetCounts(facets), isEstimate: false };
  }

  const matchedFacet = categoryId
    ? facets.find((f) => f.categoryId === categoryId)
    : undefined;
  if (matchedFacet) {
    return { count: matchedFacet.count, isEstimate: false };
  }

  return { count: loadedCount, isEstimate: Boolean(hasNextPage) };
}

export function formatProductsCountLabel(
  params: ResolveProductsTotalParams & { hasActiveFilters: boolean },
): string {
  const { count, isEstimate } = resolveProductsTotal(params);
  const suffix = params.hasActiveFilters ? " sau khi lọc" : "";
  return `${count}${isEstimate ? "+" : ""} sản phẩm${suffix}`;
}
