import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ProductRecentlyViewedSection } from "./ProductRecentlyViewedSection.tsx";
import type { Product } from "@/types";

const makeProduct = (id: string): Product => ({
  id,
  categoryId: "cat-1",
  name: `Sản phẩm ${id}`,
  thumbnail: `https://example.com/${id}.jpg`,
  status: "PUBLISHED",
  minPrice: 250000,
  onSale: false,
  discountPercent: 0,
  inStock: true,
  createdAt: "2026-10-01T00:00:00Z",
  updatedAt: "2026-10-01T00:00:00Z",
  skus: [{ id: `sku-${id}`, price: 250000, inStock: true }],
});

function renderSection(props: {
  products: Product[];
  onClear?: () => void;
  isClearing?: boolean;
}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ProductRecentlyViewedSection {...props} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("ProductRecentlyViewedSection", () => {
  it("renders nothing when products list is empty", () => {
    const { container } = renderSection({ products: [] });
    expect(container.firstChild).toBeNull();
  });

  it("renders up to 8 ProductCards and triggers onClear when clicking Xóa lịch sử", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    const products = Array.from({ length: 10 }, (_, idx) =>
      makeProduct(`p-${idx + 1}`),
    );

    renderSection({ products, onClear });

    expect(
      screen.getByRole("heading", { name: "Sản phẩm bạn vừa xem" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/^Sản phẩm p-\d+$/)).toHaveLength(8);
    expect(screen.queryByText("Sản phẩm p-9")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Xóa lịch sử" }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
