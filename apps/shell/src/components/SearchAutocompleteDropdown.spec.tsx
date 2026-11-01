import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SearchAutocompleteDropdown } from "./SearchAutocompleteDropdown.tsx";

describe("SearchAutocompleteDropdown (AC-12, AC-13, AC-14)", () => {
  const mockCategories = [
    { id: "cat_1", name: "Thời Trang Nam", count: 24 },
    { id: "cat_2", name: "Phụ Kiện Điện Tử", count: 8 },
  ];

  const mockProducts = [
    {
      id: "prod_1",
      name: "Áo polo nam thể thao thoáng khí",
      slug: "ao-polo-nam",
      thumbnail: "https://example.com/polo.jpg",
      minPrice: 189000,
    },
    {
      id: "prod_2",
      name: "Tai nghe bluetooth không dây",
      slug: "tai-nghe-bluetooth",
      thumbnail: null,
      minPrice: 350000,
    },
  ];

  it("renders empty state when both categories and products are empty", () => {
    render(
      <SearchAutocompleteDropdown
        categories={[]}
        products={[]}
        highlightedIndex={-1}
        onSelectCategory={vi.fn()}
        onSelectProduct={vi.fn()}
        onHoverItem={vi.fn()}
        searchQuery="không tìm thấy"
      />,
    );

    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(
      screen.getByText("Không tìm thấy gợi ý phù hợp"),
    ).toBeInTheDocument();
    expect(screen.getByText(/không tìm thấy/)).toBeInTheDocument();
  });

  it("renders category suggestions with counts and icon (AC-12)", () => {
    const onSelectCategory = vi.fn();
    render(
      <SearchAutocompleteDropdown
        categories={mockCategories}
        products={[]}
        highlightedIndex={-1}
        onSelectCategory={onSelectCategory}
        onSelectProduct={vi.fn()}
        onHoverItem={vi.fn()}
      />,
    );

    expect(screen.getByText("Khám phá theo danh mục")).toBeInTheDocument();
    expect(screen.getByText("Thời Trang Nam")).toBeInTheDocument();
    expect(screen.getByText("(24)")).toBeInTheDocument();
    expect(screen.getByText("Phụ Kiện Điện Tử")).toBeInTheDocument();
    expect(screen.getByText("(8)")).toBeInTheDocument();

    // Click on category
    fireEvent.mouseDown(screen.getByText("Thời Trang Nam"));
    expect(onSelectCategory).toHaveBeenCalledWith(mockCategories[0]);
  });

  it("renders product preview items with thumbnail and formatted VND price (AC-13)", () => {
    const onSelectProduct = vi.fn();
    render(
      <SearchAutocompleteDropdown
        categories={[]}
        products={mockProducts}
        highlightedIndex={-1}
        onSelectCategory={vi.fn()}
        onSelectProduct={onSelectProduct}
        onHoverItem={vi.fn()}
      />,
    );

    expect(screen.getByText("Sản phẩm gợi ý")).toBeInTheDocument();
    expect(
      screen.getByText("Áo polo nam thể thao thoáng khí"),
    ).toBeInTheDocument();
    expect(screen.getByText("từ 189.000 ₫")).toBeInTheDocument();
    expect(
      screen.getByText("Tai nghe bluetooth không dây"),
    ).toBeInTheDocument();
    expect(screen.getByText("từ 350.000 ₫")).toBeInTheDocument();

    // Click on product
    fireEvent.mouseDown(screen.getByText("Áo polo nam thể thao thoáng khí"));
    expect(onSelectProduct).toHaveBeenCalledWith(mockProducts[0]);
  });

  it("handles keyboard highlight and mouse hover (AC-14)", () => {
    const onHoverItem = vi.fn();
    const { rerender } = render(
      <SearchAutocompleteDropdown
        categories={mockCategories}
        products={mockProducts}
        highlightedIndex={0} // First category
        onSelectCategory={vi.fn()}
        onSelectProduct={vi.fn()}
        onHoverItem={onHoverItem}
      />,
    );

    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(4);

    // First category is highlighted
    expect(options[0]).toHaveAttribute("aria-selected", "true");
    expect(options[1]).toHaveAttribute("aria-selected", "false");

    // Rerender with highlightedIndex = 2 (first product)
    rerender(
      <SearchAutocompleteDropdown
        categories={mockCategories}
        products={mockProducts}
        highlightedIndex={2}
        onSelectCategory={vi.fn()}
        onSelectProduct={vi.fn()}
        onHoverItem={onHoverItem}
      />,
    );

    expect(options[0]).toHaveAttribute("aria-selected", "false");
    expect(options[2]).toHaveAttribute("aria-selected", "true");

    // Hover item
    fireEvent.mouseEnter(options[1]);
    expect(onHoverItem).toHaveBeenCalledWith(1);
  });
});
