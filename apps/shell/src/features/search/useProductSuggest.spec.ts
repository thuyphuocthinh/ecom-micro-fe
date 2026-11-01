import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";
import { catalogService } from "@/services/catalog.service.ts";
import { useProductSuggest } from "./useProductSuggest.ts";

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

describe("useProductSuggest", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not call getSuggest when query length is less than 2", async () => {
    const getSuggestSpy = vi.spyOn(catalogService, "getSuggest");
    const wrapper = createWrapper();

    const { result, rerender } = renderHook(
      ({ q }) => useProductSuggest(q, { debounceMs: 150 }),
      {
        wrapper,
        initialProps: { q: "" },
      },
    );

    expect(result.current.hasSuggestions).toBe(false);
    expect(result.current.isLoading).toBe(false);

    // Update with 1 character
    rerender({ q: "a" });
    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(result.current.debouncedQuery).toBe("a");
    expect(getSuggestSpy).not.toHaveBeenCalled();
    expect(result.current.hasSuggestions).toBe(false);
  });

  it("debounces query and fetches suggestions when query >= 2 characters", async () => {
    const mockResponse = {
      query: "ao",
      categories: [{ name: "Thời Trang Nam", count: 12 }],
      products: [
        {
          id: "prod_1",
          name: "Áo polo nam basic",
          slug: "ao-polo-nam",
          thumbnail: "https://example.com/polo.jpg",
          minPrice: 150000,
        },
      ],
    };

    const getSuggestSpy = vi
      .spyOn(catalogService, "getSuggest")
      .mockResolvedValue(mockResponse);

    const wrapper = createWrapper();

    const { result, rerender } = renderHook(
      ({ q }) => useProductSuggest(q, { debounceMs: 150 }),
      {
        wrapper,
        initialProps: { q: "a" },
      },
    );

    // Change to 'ao' before debounce finishes
    rerender({ q: "ao" });
    expect(getSuggestSpy).not.toHaveBeenCalled();

    // Advance debounce timer
    act(() => {
      vi.advanceTimersByTime(160);
    });

    expect(result.current.debouncedQuery).toBe("ao");

    await waitFor(() => {
      expect(getSuggestSpy).toHaveBeenCalledWith("ao", 4);
      expect(result.current.hasSuggestions).toBe(true);
      expect(result.current.suggestions.categories).toHaveLength(1);
      expect(result.current.suggestions.products).toHaveLength(1);
    });
  });

  it("gracefully degrades when getSuggest fails without throwing uncaught errors", async () => {
    const getSuggestSpy = vi
      .spyOn(catalogService, "getSuggest")
      .mockRejectedValue(new Error("Network Error"));

    const wrapper = createWrapper();

    const { result } = renderHook(
      () => useProductSuggest("laptop", { debounceMs: 50 }),
      { wrapper },
    );

    act(() => {
      vi.advanceTimersByTime(60);
    });

    await waitFor(() => {
      expect(getSuggestSpy).toHaveBeenCalledWith("laptop", 4);
      expect(result.current.isError).toBe(true);
      expect(result.current.hasSuggestions).toBe(false);
      expect(result.current.suggestions.products).toEqual([]);
      expect(result.current.suggestions.categories).toEqual([]);
    });
  });
});
