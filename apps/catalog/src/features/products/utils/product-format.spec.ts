import { describe, it, expect } from "vitest";
import {
  formatVnd,
  formatProductPriceLabel,
  formatDiscountBadge,
  formatPriceRangeLabel,
  resolveProductsTotal,
  formatProductsCountLabel,
} from "./product-format.ts";
import type { CategoryFacet } from "@/types";

const facets: CategoryFacet[] = [
  { categoryId: "cat-phones", name: "Điện thoại", count: 12 },
  { categoryId: "cat-laptops", name: "Laptop", count: 8 },
];

describe("product-format utilities", () => {
  it("formats VND correctly", () => {
    expect(formatVnd(1500000)).toMatch(/1\.500\.000\s?₫/);
    expect(formatVnd(0)).toMatch(/0\s?₫/);
    expect(formatVnd(null)).toMatch(/0\s?₫/);
  });

  it("formats product price label with 'từ' for multiple SKUs", () => {
    expect(formatProductPriceLabel(500000, 2)).toMatch(
      /từ\s1\.500\.000\s?₫|từ\s500\.000\s?₫/,
    );
    expect(formatProductPriceLabel(500000, 1)).toMatch(/500\.000\s?₫/);
    expect(formatProductPriceLabel(null, 1)).toBe("Liên hệ");
  });

  it("formats discount percentage badge", () => {
    expect(formatDiscountBadge(15)).toBe("-15%");
    expect(formatDiscountBadge(0)).toBe("");
    expect(formatDiscountBadge(-5)).toBe("");
  });

  it("formats price range chip labels for min/max combinations", () => {
    expect(formatPriceRangeLabel(0, 500000)).toMatch(/0\s?₫ – 500\.000\s?₫/);
    expect(formatPriceRangeLabel(1000000, undefined)).toMatch(
      /Từ 1\.000\.000\s?₫/,
    );
    expect(formatPriceRangeLabel(undefined, 2000000)).toMatch(
      /Dưới 2\.000\.000\s?₫/,
    );
    expect(formatPriceRangeLabel(undefined, undefined)).toBeNull();
  });

  describe("resolveProductsTotal & formatProductsCountLabel", () => {
    it("prefers numbered metaTotal and reflects totalCapped as estimate", () => {
      expect(
        resolveProductsTotal({
          metaTotal: 1000,
          totalCapped: true,
          facets,
          loadedCount: 12,
          hasNextPage: true,
        }),
      ).toEqual({ count: 1000, isEstimate: true });

      expect(
        formatProductsCountLabel({
          metaTotal: 1000,
          totalCapped: true,
          facets,
          loadedCount: 12,
          hasActiveFilters: false,
        }),
      ).toBe("1000+ sản phẩm");
    });

    it("uses facets sum for unfiltered cursor mode and matched facet for root category", () => {
      expect(
        resolveProductsTotal({
          facets,
          loadedCount: 12,
          hasNextPage: true,
        }),
      ).toEqual({ count: 20, isEstimate: false });

      expect(
        resolveProductsTotal({
          facets,
          categoryId: "cat-laptops",
          loadedCount: 8,
          hasNextPage: false,
        }),
      ).toEqual({ count: 8, isEstimate: false });
    });

    it("falls back to loadedCount with '+' only when cursor hasNextPage on child or unloaded facets", () => {
      expect(
        formatProductsCountLabel({
          facets,
          categoryId: "cat-child-gaming",
          loadedCount: 12,
          hasNextPage: true,
          hasActiveFilters: true,
        }),
      ).toBe("12+ sản phẩm sau khi lọc");

      expect(
        formatProductsCountLabel({
          facets: [],
          loadedCount: 12,
          hasNextPage: true,
          hasActiveFilters: false,
        }),
      ).toBe("12+ sản phẩm");

      expect(
        formatProductsCountLabel({
          facets: [],
          loadedCount: 5,
          hasNextPage: false,
          hasActiveFilters: true,
        }),
      ).toBe("5 sản phẩm sau khi lọc");
    });
  });
});
