import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { catalogService } from "@/services/catalog.service.ts";
import { HeaderSearch } from "./HeaderSearch.tsx";

function renderHeaderSearch(initialUrl = "/") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialUrl]}>
        <HeaderSearch />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("HeaderSearch (AC-11, AC-12, AC-13, AC-14, AC-15)", () => {
  const mockSuggestData = {
    query: "ao",
    categories: [{ id: "cat-1", name: "Thời Trang Nam", count: 15 }],
    products: [
      {
        id: "p-101",
        name: "Áo polo nam thể thao",
        slug: "ao-polo-nam",
        thumbnail: "https://example.com/polo.jpg",
        minPrice: 189000,
      },
    ],
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("opens autocomplete dropdown when typing >= 2 characters with suggestions (AC-11, AC-12, AC-13)", async () => {
    vi.spyOn(catalogService, "getSuggest").mockResolvedValue(mockSuggestData);
    const user = userEvent.setup();
    renderHeaderSearch("/");

    const input = screen.getByRole("searchbox", { name: "Tìm sản phẩm" });
    expect(input).toHaveAttribute("aria-expanded", "false");

    await user.type(input, "ao");

    expect(
      await screen.findByText("Khám phá theo danh mục"),
    ).toBeInTheDocument();
    expect(screen.getByText("Thời Trang Nam")).toBeInTheDocument();
    expect(screen.getByText("Áo polo nam thể thao")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-expanded", "true");
  });

  it("closes dropdown on Escape key (AC-14)", async () => {
    vi.spyOn(catalogService, "getSuggest").mockResolvedValue(mockSuggestData);
    const user = userEvent.setup();
    renderHeaderSearch("/");

    const input = screen.getByRole("searchbox", { name: "Tìm sản phẩm" });
    await user.type(input, "ao");

    expect(
      await screen.findByText("Khám phá theo danh mục"),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(
      screen.queryByText("Khám phá theo danh mục"),
    ).not.toBeInTheDocument();
  });

  it("navigates keyboard selection with ArrowDown and Enter (AC-14)", async () => {
    vi.spyOn(catalogService, "getSuggest").mockResolvedValue(mockSuggestData);
    const user = userEvent.setup();
    renderHeaderSearch("/");

    const input = screen.getByRole("searchbox", { name: "Tìm sản phẩm" });
    await user.type(input, "ao");

    expect(
      await screen.findByText("Khám phá theo danh mục"),
    ).toBeInTheDocument();

    await user.keyboard("{ArrowDown}");
    const catOption = screen.getByRole("option", {
      name: /Thời Trang Nam/i,
    });
    expect(catOption).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{Enter}");
    expect(
      screen.queryByText("Khám phá theo danh mục"),
    ).not.toBeInTheDocument();
  });

  it("closes dropdown when clicking outside (AC-14)", async () => {
    vi.spyOn(catalogService, "getSuggest").mockResolvedValue(mockSuggestData);
    const user = userEvent.setup();
    renderHeaderSearch("/");

    const input = screen.getByRole("searchbox", { name: "Tìm sản phẩm" });
    await user.type(input, "ao");

    expect(
      await screen.findByText("Khám phá theo danh mục"),
    ).toBeInTheDocument();

    await user.click(document.body);
    expect(
      screen.queryByText("Khám phá theo danh mục"),
    ).not.toBeInTheDocument();
  });
});
