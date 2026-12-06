import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RECENTLY_VIEWED_STORAGE_KEY,
  readRecentlyViewedIds,
  session,
} from "@ecom/api";
import { catalogService, type ApiProduct } from "@/services/catalog.service.ts";
import { RecentlyViewedSection } from "./RecentlyViewedSection.tsx";

const makeApiProduct = (i: number): ApiProduct => ({
  id: `prod-${i}`,
  name: `Tai nghe #${i}`,
  thumbnail: `https://example.com/img-${i}.jpg`,
  minPrice: 200000 * i,
  onSale: i === 1,
  inStock: i !== 2,
  skus: [
    {
      id: `sku-${i}`,
      price: 200000 * i,
      compareAtPrice: i === 1 ? 300000 : null,
    },
  ],
});

function renderSection(
  props: {
    onAddToCart?: (product: unknown) => void;
    isAdding?: (skuId: string) => boolean;
  } = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RecentlyViewedSection
          onAddToCart={props.onAddToCart ?? vi.fn()}
          isAdding={props.isAdding}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("RecentlyViewedSection (apps/shell)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    session.clear();
  });

  afterEach(() => {
    localStorage.clear();
    session.clear();
  });

  it("renders nothing when guest history is empty", () => {
    const { container } = renderSection();
    expect(container.firstChild).toBeNull();
  });

  it("renders up to 8 cards with real product <img> thumbnails, add-to-cart, and clear action", async () => {
    const user = userEvent.setup();
    const onAddToCart = vi.fn();
    const ids = Array.from({ length: 10 }, (_, idx) => `prod-${idx + 1}`);
    localStorage.setItem(RECENTLY_VIEWED_STORAGE_KEY, JSON.stringify(ids));
    const spy = vi
      .spyOn(catalogService, "getProductsByIds")
      .mockResolvedValue(
        ids.slice(0, 8).map((_, idx) => makeApiProduct(idx + 1)),
      );

    renderSection({ onAddToCart });

    expect(
      await screen.findByRole("heading", { name: "Sản phẩm bạn vừa xem" }),
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledWith(ids.slice(0, 8), expect.any(Object));

    const firstImg = screen.getByAltText("Tai nghe #1");
    expect(firstImg.tagName).toBe("IMG");
    expect(firstImg).toHaveAttribute("src", "https://example.com/img-1.jpg");

    // 8 items max; out-of-stock item (#2) shows disabled "Hết hàng" button
    expect(screen.getAllByRole("img")).toHaveLength(8);
    expect(
      screen.getByRole("button", { name: "Thêm vào giỏ: Tai nghe #2" }),
    ).toBeDisabled();

    await user.click(
      screen.getByRole("button", { name: "Thêm vào giỏ: Tai nghe #1" }),
    );
    expect(onAddToCart).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "prod-1",
        skuId: "sku-1",
        name: "Tai nghe #1",
        thumbnail: "https://example.com/img-1.jpg",
      }),
    );

    await user.click(screen.getByRole("button", { name: "Xóa lịch sử" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "Sản phẩm bạn vừa xem" }),
      ).not.toBeInTheDocument(),
    );
    expect(readRecentlyViewedIds()).toEqual([]);
  });

  it("fetches server recently viewed when signed in", async () => {
    session.set({ accessToken: "acc", refreshToken: "ref" });
    const spy = vi
      .spyOn(catalogService, "getRecentlyViewed")
      .mockResolvedValue([makeApiProduct(1)]);

    renderSection();

    expect(await screen.findByAltText("Tai nghe #1")).toBeInTheDocument();
    expect(spy).toHaveBeenCalledWith(8, expect.any(Object));
  });
});
