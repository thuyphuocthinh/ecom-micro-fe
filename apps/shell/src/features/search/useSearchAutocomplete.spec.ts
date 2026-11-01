import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";
import { catalogService } from "@/services/catalog.service.ts";
import { useSearchAutocomplete } from "./useSearchAutocomplete.ts";

function createWrapper(initialUrl = "/") {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: ReactNode }) =>
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(MemoryRouter, { initialEntries: [initialUrl] }, children),
    );
}

describe("useSearchAutocomplete", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("synchronizes searchQuery with url parameter q when on /search", () => {
    const wrapper = createWrapper("/search?q=tai%20nghe");
    const { result } = renderHook(() => useSearchAutocomplete(), { wrapper });

    expect(result.current.searchQuery).toBe("tai nghe");
  });

  it("leaves searchQuery empty when not on /search", () => {
    const wrapper = createWrapper("/?q=tai%20nghe");
    const { result } = renderHook(() => useSearchAutocomplete(), { wrapper });

    expect(result.current.searchQuery).toBe("");
  });

  it("handles keyboard navigation and selection", async () => {
    const mockSuggestData = {
      query: "ao",
      categories: [{ name: "Thời Trang Nam", count: 12 }],
      products: [
        {
          id: "prod_1",
          name: "Áo polo nam",
          slug: "ao-polo-nam",
          thumbnail: null,
          minPrice: 150000,
        },
      ],
    };

    vi.spyOn(catalogService, "getSuggest").mockResolvedValue(mockSuggestData);

    const wrapper = createWrapper("/");
    const { result } = renderHook(() => useSearchAutocomplete(), { wrapper });

    // Open dropdown and set query
    act(() => {
      result.current.setSearchQuery("ao");
      result.current.setIsDropdownOpen(true);
      result.current.setHighlightedIndex(-1);
    });

    expect(result.current.isDropdownOpen).toBe(true);

    // Wait for debounce and query to resolve suggestions
    await waitFor(() => {
      expect(result.current.hasSuggestions).toBe(true);
    });

    // ArrowDown to category (index 0)
    act(() => {
      const event = {
        key: "ArrowDown",
        preventDefault: vi.fn(),
      } as unknown as React.KeyboardEvent<HTMLInputElement>;
      result.current.handleKeyDown(event);
    });

    expect(result.current.highlightedIndex).toBe(0);

    // Escape closes dropdown
    act(() => {
      const event = {
        key: "Escape",
        preventDefault: vi.fn(),
      } as unknown as React.KeyboardEvent<HTMLInputElement>;
      result.current.handleKeyDown(event);
    });

    expect(result.current.isDropdownOpen).toBe(false);
    expect(result.current.highlightedIndex).toBe(-1);
  });
});
