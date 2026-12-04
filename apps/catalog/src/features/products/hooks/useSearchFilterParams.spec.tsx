import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation } from "react-router";
import { useSearchFilterParams } from "./useSearchFilterParams.ts";

function renderFilterHook(initialEntry = "/search") {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={[initialEntry]}>{children}</MemoryRouter>
    );
  }

  return renderHook(
    () => ({
      ...useSearchFilterParams(),
      search: useLocation().search,
    }),
    { wrapper: Wrapper },
  );
}

describe("useSearchFilterParams", () => {
  it("parses URL search params, trims query in facetFilters, and ignores invalid prices", () => {
    const { result } = renderFilterHook(
      "/search?q=%20%20iphone%20%20&category=cat-phones&minPrice=abc&maxPrice=-100&inStock=true&onSale=true&sort=price_asc",
    );

    expect(result.current.currentQ).toBe("  iphone  ");
    expect(result.current.currentCategory).toBe("cat-phones");
    expect(result.current.currentMinPrice).toBeUndefined();
    expect(result.current.currentMaxPrice).toBeUndefined();
    expect(result.current.currentInStock).toBe(true);
    expect(result.current.currentOnSale).toBe(true);
    expect(result.current.currentSort).toBe("price_asc");
    expect(result.current.priceChipLabel).toBeNull();
    expect(result.current.facetFilters).toEqual({
      search: "iphone",
      minPrice: undefined,
      maxPrice: undefined,
      inStock: "true",
      onSale: "true",
    });
    expect(result.current.hasActiveFilters).toBe(true);
    expect(result.current.activeFiltersCount).toBe(3); // category + inStock + onSale
  });

  it("handles valid minPrice=0 and computes price chip and filter count", () => {
    const { result } = renderFilterHook("/search?minPrice=0&maxPrice=5000000");

    expect(result.current.currentMinPrice).toBe(0);
    expect(result.current.currentMaxPrice).toBe(5000000);
    expect(result.current.facetFilters.minPrice).toBe(0);
    expect(result.current.priceChipLabel).toMatch(/0\s?₫.*5\.000\.000\s?₫/);
    expect(result.current.activeFiltersCount).toBe(1);
  });

  it("drops sort=relevance when removing query q to prevent backend CAT-017 400", () => {
    const { result } = renderFilterHook(
      "/search?q=iphone&sort=relevance&category=cat-phones",
    );

    act(() => {
      result.current.handleRemoveQuery();
    });

    expect(result.current.currentQ).toBe("");
    expect(result.current.currentSort).toBe("newest");
    expect(result.current.currentCategory).toBe("cat-phones");
    expect(result.current.search).toBe("?category=cat-phones");
  });

  it("preserves non-relevance sort when removing query q", () => {
    const { result } = renderFilterHook("/search?q=iphone&sort=price_asc");

    act(() => {
      result.current.handleRemoveQuery();
    });

    expect(result.current.currentSort).toBe("price_asc");
    expect(result.current.search).toBe("?sort=price_asc");
  });

  it("updates and clears category, price range, status flags, and sort cleanly", () => {
    const { result } = renderFilterHook("/search?q=laptop");

    act(() => result.current.handleCategoryChange("cat-laptops"));
    expect(result.current.search).toContain("category=cat-laptops");

    act(() =>
      result.current.handlePriceRangeChange({
        minPrice: 10000000,
        maxPrice: 30000000,
      }),
    );
    expect(result.current.search).toContain("minPrice=10000000");
    expect(result.current.search).toContain("maxPrice=30000000");

    act(() => result.current.handleInStockChange(true));
    act(() => result.current.handleOnSaleChange(true));
    act(() => result.current.handleSortChange("price_desc"));
    expect(result.current.currentInStock).toBe(true);
    expect(result.current.currentOnSale).toBe(true);
    expect(result.current.currentSort).toBe("price_desc");

    act(() => result.current.handleSortChange("newest"));
    expect(result.current.search).not.toContain("sort=");

    act(() => result.current.handleInStockChange(false));
    act(() => result.current.handleOnSaleChange(false));
    expect(result.current.search).not.toContain("inStock=");
    expect(result.current.search).not.toContain("onSale=");

    act(() => result.current.handleClearAllFilters());
    expect(result.current.search).toBe("");
  });
});
