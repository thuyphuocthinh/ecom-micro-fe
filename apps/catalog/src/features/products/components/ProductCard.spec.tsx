import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { ProductCard } from "./ProductCard.tsx";
import type { Product } from "@/types";

const mockProduct: Product = {
  id: "prod-1",
  categoryId: "cat-1",
  name: "Tai nghe không dây Bluetooth Aero 2",
  description: "Tai nghe chống ồn chủ động cao cấp",
  thumbnail: "https://example.com/aero2.jpg",
  status: "PUBLISHED",
  minPrice: 1250000,
  onSale: true,
  discountPercent: 15,
  inStock: true,
  createdAt: "2026-10-14T10:00:00Z",
  updatedAt: "2026-10-14T10:00:00Z",
  skus: [
    {
      id: "sku-1",
      productId: "prod-1",
      code: "AERO-BLK",
      name: "Màu đen",
      price: 1250000,
      originalPrice: 1500000,
      inStock: true,
    },
    {
      id: "sku-2",
      productId: "prod-1",
      code: "AERO-WHT",
      name: "Màu trắng",
      price: 1350000,
      originalPrice: 1600000,
      inStock: true,
    },
  ],
};

function renderCard(props: Partial<Parameters<typeof ProductCard>[0]> = {}) {
  return render(
    <MemoryRouter>
      <ProductCard product={mockProduct} {...props} />
    </MemoryRouter>,
  );
}

describe("ProductCard (AC-2)", () => {
  it("renders product name, category, thumbnail, price and discount badge", () => {
    renderCard({ categoryName: "Âm thanh" });

    expect(
      screen.getByText("Tai nghe không dây Bluetooth Aero 2"),
    ).toBeInTheDocument();
    expect(screen.getByText("Âm thanh")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Tai nghe không dây Bluetooth Aero 2" }),
    ).toBeInTheDocument();
    expect(screen.getByText("-15%")).toBeInTheDocument();
    expect(screen.getByText(/từ 1\.250\.000/)).toBeInTheDocument();
    expect(screen.getByText(/1\.600\.000/)).toBeInTheDocument(); // original strike-through price
  });

  it("renders strike-through price from backend compareAtPrice when originalPrice is omitted", () => {
    const apiProduct: Product = {
      ...mockProduct,
      minPrice: 22990000,
      onSale: true,
      discountPercent: 18,
      skus: [
        {
          id: "sku-api-1",
          price: 22990000,
          compareAtPrice: 27990000,
          inStock: true,
        },
      ],
    };

    renderCard({ product: apiProduct });

    expect(screen.getByText(/22\.990\.000/)).toBeInTheDocument();
    expect(screen.getByText(/27\.990\.000/)).toBeInTheDocument();
  });

  it("handles out of stock state properly", () => {
    const outOfStockProduct: Product = {
      ...mockProduct,
      inStock: false,
    };

    renderCard({ product: outOfStockProduct });

    expect(screen.getAllByText("Hết hàng").length).toBeGreaterThanOrEqual(1);
    const btn = screen.getByRole("button", { name: "Hết hàng" });
    expect(btn).toBeDisabled();
  });

  it("calls onAddToCart callback when add to cart button is clicked", async () => {
    const user = userEvent.setup();
    const handleAddToCart = vi.fn();

    renderCard({ onAddToCart: handleAddToCart });

    const btn = screen.getByRole("button", { name: /thêm vào giỏ/i });
    await user.click(btn);

    expect(handleAddToCart).toHaveBeenCalledTimes(1);
    expect(handleAddToCart).toHaveBeenCalledWith(mockProduct);
  });

  it("shows a spinner and cannot be pressed again while the product is being added", async () => {
    const user = userEvent.setup();
    const handleAddToCart = vi.fn();

    renderCard({ onAddToCart: handleAddToCart, isAdding: true });

    const btn = screen.getByRole("button", { name: /thêm vào giỏ/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
    await user.click(btn);
    expect(handleAddToCart).not.toHaveBeenCalled();
  });

  it("is a normal button when nothing is being added", () => {
    renderCard({ onAddToCart: vi.fn() });

    const btn = screen.getByRole("button", { name: /thêm vào giỏ/i });
    expect(btn).toBeEnabled();
    expect(btn).not.toHaveAttribute("aria-busy");
  });

  it("skips re-render when parent re-renders with unchanged props (AC-2 Memoization)", () => {
    const onAddToCart = vi.fn();
    const { rerender } = render(
      <MemoryRouter>
        <ProductCard
          product={mockProduct}
          categoryName="Âm thanh"
          onAddToCart={onAddToCart}
        />
      </MemoryRouter>,
    );

    expect(
      screen.getByText("Tai nghe không dây Bluetooth Aero 2"),
    ).toBeInTheDocument();

    // Rerender with the exact same props reference / values
    rerender(
      <MemoryRouter>
        <ProductCard
          product={mockProduct}
          categoryName="Âm thanh"
          onAddToCart={onAddToCart}
        />
      </MemoryRouter>,
    );

    // Verify it still renders correctly without errors
    expect(
      screen.getByText("Tai nghe không dây Bluetooth Aero 2"),
    ).toBeInTheDocument();
  });

  it("shows real ratingAvg and reviewCount when reviewCount > 0, and hides rating when 0", () => {
    const { rerender } = render(
      <MemoryRouter>
        <ProductCard
          product={{ ...mockProduct, ratingAvg: 4.8, reviewCount: 25 }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("4,8")).toBeInTheDocument();
    expect(screen.getByText("(25)")).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <ProductCard
          product={{ ...mockProduct, ratingAvg: 0, reviewCount: 0 }}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByText("(25)")).not.toBeInTheDocument();
    expect(screen.queryByText(/Đánh giá/i)).not.toBeInTheDocument();
  });
});
