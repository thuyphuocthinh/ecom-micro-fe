import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProductFilters } from "./ProductFilters.tsx";

const mockFacets = [
  { categoryId: "cat_1", name: "Điện thoại", count: 120 },
  { categoryId: "cat_2", name: "Laptop", count: 85 },
];

describe("ProductFilters (Compound Component)", () => {
  it("renders all compound parts inside ProductFilters root", () => {
    render(
      <ProductFilters
        facets={mockFacets}
        filters={{ categoryId: "cat_1" }}
        totalProductsCount={205}
        onCategoryChange={vi.fn()}
        onPriceRangeChange={vi.fn()}
        onInStockChange={vi.fn()}
        onOnSaleChange={vi.fn()}
        onClearAll={vi.fn()}
      >
        <ProductFilters.Categories />
        <ProductFilters.PriceRange />
        <ProductFilters.Status />
        <ProductFilters.Reset />
      </ProductFilters>,
    );

    expect(screen.getByText("Nhóm hàng")).toBeInTheDocument();
    expect(screen.getByText("Khoảng giá")).toBeInTheDocument();
    expect(screen.getByText("Tình trạng")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Đặt lại bộ lọc" }),
    ).toBeInTheDocument();
  });

  it("calls onInStockChange and onOnSaleChange when status checkboxes are toggled", async () => {
    const user = userEvent.setup();
    const handleInStockChange = vi.fn();
    const handleOnSaleChange = vi.fn();

    render(
      <ProductFilters
        facets={mockFacets}
        filters={{ inStock: false, onSale: false }}
        onCategoryChange={vi.fn()}
        onPriceRangeChange={vi.fn()}
        onInStockChange={handleInStockChange}
        onOnSaleChange={handleOnSaleChange}
        onClearAll={vi.fn()}
      >
        <ProductFilters.Status />
      </ProductFilters>,
    );

    const inStockCheckbox = screen.getByLabelText("Chỉ sản phẩm còn hàng");
    const onSaleCheckbox = screen.getByLabelText("Đang giảm giá");

    await user.click(inStockCheckbox);
    expect(handleInStockChange).toHaveBeenCalledWith(true);

    await user.click(onSaleCheckbox);
    expect(handleOnSaleChange).toHaveBeenCalledWith(true);
  });

  it("calls onClearAll when Reset button is clicked", async () => {
    const user = userEvent.setup();
    const handleClearAll = vi.fn();

    render(
      <ProductFilters
        facets={mockFacets}
        filters={{ inStock: true }}
        onCategoryChange={vi.fn()}
        onPriceRangeChange={vi.fn()}
        onInStockChange={vi.fn()}
        onOnSaleChange={vi.fn()}
        onClearAll={handleClearAll}
      >
        <ProductFilters.Reset />
      </ProductFilters>,
    );

    await user.click(screen.getByRole("button", { name: "Đặt lại bộ lọc" }));
    expect(handleClearAll).toHaveBeenCalledTimes(1);
  });

  it("renders mobile drawer when isOpen is true and closes via close button", async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();

    render(
      <ProductFilters
        facets={mockFacets}
        filters={{}}
        onCategoryChange={vi.fn()}
        onPriceRangeChange={vi.fn()}
        onInStockChange={vi.fn()}
        onOnSaleChange={vi.fn()}
        onClearAll={vi.fn()}
      >
        <ProductFilters.Drawer isOpen={true} onClose={handleClose}>
          <ProductFilters.Status />
        </ProductFilters.Drawer>
      </ProductFilters>,
    );

    expect(
      screen.getByRole("dialog", { name: "Bộ lọc tìm kiếm" }),
    ).toBeInTheDocument();

    const closeButton = screen.getByRole("button", { name: "Đóng bộ lọc" });
    await user.click(closeButton);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("throws error when compound part is used outside ProductFilters", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ProductFilters.Status />)).toThrow(
      "<ProductFilters.*> compound parts must be used within <ProductFilters>",
    );
    spy.mockRestore();
  });
});
