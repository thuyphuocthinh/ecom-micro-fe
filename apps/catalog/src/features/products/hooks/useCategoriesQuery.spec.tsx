import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useResolvedCategory } from "./useCategoriesQuery.ts";
import { categoryService } from "@/services/category.service.ts";
import type { Category, CategoryFacet } from "@/types";

vi.mock("@/services/category.service.ts", () => ({
  categoryService: {
    getCategories: vi.fn(),
    getCategoryById: vi.fn(),
  },
}));

const rootCategories: Category[] = [
  { id: "cat-elec", name: "Điện tử", slug: "dien-tu", parentId: null },
  { id: "cat-books", name: "Sách", slug: "sach", parentId: null },
];

const facets: CategoryFacet[] = [
  { categoryId: "cat-elec", name: "Điện tử", count: 10 },
];

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

describe("useResolvedCategory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(categoryService.getCategories).mockResolvedValue({
      data: rootCategories,
    });
  });

  it("resolves root category by slug or name without calling getCategoryById", async () => {
    const { result } = renderHook(
      () => useResolvedCategory("DIEN-TU", { facets }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.category?.id).toBe("cat-elec");
    });

    expect(result.current.resolvedCategoryId).toBe("cat-elec");
    expect(result.current.activeCategoryName).toBe("Điện tử");
    expect(result.current.categoryNames).toEqual({
      "cat-elec": "Điện tử",
      "cat-books": "Sách",
    });
    expect(categoryService.getCategoryById).not.toHaveBeenCalled();
  });

  it("fetches child category detail once when not found in root categories", async () => {
    const childCategory: Category = {
      id: "cat-phones",
      name: "Điện thoại",
      slug: "dien-thoai",
      parentId: "cat-elec",
    };
    vi.mocked(categoryService.getCategoryById).mockResolvedValue({
      data: childCategory,
    });

    const { result } = renderHook(
      () => useResolvedCategory("cat-phones", { facets }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.activeCategoryName).toBe("Điện thoại");
    });

    expect(categoryService.getCategoryById).toHaveBeenCalledTimes(1);
    expect(categoryService.getCategoryById).toHaveBeenCalledWith("cat-phones");
    expect(result.current.resolvedCategoryId).toBe("cat-phones");
    expect(result.current.categoryNames["cat-phones"]).toBe("Điện thoại");
  });

  it("skips detail lookup when skipDetailLookup is true", async () => {
    const { result } = renderHook(
      () =>
        useResolvedCategory("cat-phones", {
          skipDetailLookup: true,
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.categories).toHaveLength(2);
    });

    expect(categoryService.getCategoryById).not.toHaveBeenCalled();
    expect(result.current.resolvedCategoryId).toBe("cat-phones");
    expect(result.current.activeCategoryName).toBeUndefined();
  });

  it("handles failed detail lookup gracefully and keeps param as fallback id", async () => {
    vi.mocked(categoryService.getCategoryById).mockRejectedValue(
      new Error("Not found"),
    );

    const { result } = renderHook(() => useResolvedCategory("unknown-cat"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(categoryService.getCategoryById).toHaveBeenCalledWith(
        "unknown-cat",
      );
    });

    expect(result.current.resolvedCategoryId).toBe("unknown-cat");
    expect(result.current.activeCategoryName).toBeUndefined();
  });
});
