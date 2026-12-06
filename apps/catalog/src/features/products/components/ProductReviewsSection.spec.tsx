import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { reviewService } from "@/services/review.service.ts";
import { ProductReviewsSection } from "./ProductReviewsSection.tsx";

vi.mock("@/services/review.service.ts", () => ({
  reviewService: {
    getProductReviews: vi.fn(),
  },
}));

function renderSection(productId = "prod_1") {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ProductReviewsSection productId={productId} />
    </QueryClientProvider>,
  );
}

describe("ProductReviewsSection (AC-3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders loading skeleton while request is in flight", () => {
    vi.mocked(reviewService.getProductReviews).mockReturnValue(
      new Promise(() => {}),
    );

    const { container } = renderSection();
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
  });

  it("renders error state and retries when clicking Thử lại", async () => {
    const user = userEvent.setup();
    vi.mocked(reviewService.getProductReviews)
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({
        summary: {
          ratingAvg: 0,
          reviewCount: 0,
          breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        },
        items: [],
        meta: { hasMore: false, nextCursor: null },
      });

    renderSection();

    await waitFor(() => {
      expect(
        screen.getByText("Không thể tải danh sách đánh giá lúc này."),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Thử lại" }));

    await waitFor(() => {
      expect(
        screen.getByText("Chưa có đánh giá nào cho sản phẩm này"),
      ).toBeInTheDocument();
    });
    expect(reviewService.getProductReviews).toHaveBeenCalledTimes(2);
  });

  it("renders empty state when reviewCount is 0", async () => {
    vi.mocked(reviewService.getProductReviews).mockResolvedValue({
      summary: {
        ratingAvg: 0,
        reviewCount: 0,
        breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      },
      items: [],
      meta: { hasMore: false, nextCursor: null },
    });

    renderSection();

    await waitFor(() => {
      expect(
        screen.getByText("Chưa có đánh giá nào cho sản phẩm này"),
      ).toBeInTheDocument();
    });
  });

  it("renders summary, verified items (including optional null comment), filters, sort and cursor pagination", async () => {
    const user = userEvent.setup();
    vi.mocked(reviewService.getProductReviews)
      .mockResolvedValueOnce({
        summary: {
          ratingAvg: 4.5,
          reviewCount: 2,
          breakdown: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 },
        },
        items: [
          {
            id: "rev_1",
            productId: "prod_1",
            authorName: "Nguyễn Minh",
            variantLabel: "Màu: Đen · Size: L",
            rating: 5,
            comment: "Chất liệu rất ổn, giao nhanh.",
            verifiedPurchase: true,
            createdAt: "2026-12-06T01:00:00.000Z",
          },
        ],
        meta: { hasMore: true, nextCursor: "cursor_page_2" },
      })
      .mockResolvedValueOnce({
        summary: {
          ratingAvg: 4.5,
          reviewCount: 2,
          breakdown: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 },
        },
        items: [
          {
            id: "rev_2",
            productId: "prod_1",
            authorName: "Trần Lan",
            variantLabel: null,
            rating: 4,
            comment: null,
            verifiedPurchase: true,
            createdAt: "2026-12-05T01:00:00.000Z",
          },
        ],
        meta: { hasMore: false, nextCursor: null },
      })
      .mockResolvedValueOnce({
        summary: {
          ratingAvg: 4.5,
          reviewCount: 2,
          breakdown: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 },
        },
        items: [],
        meta: { hasMore: false, nextCursor: null },
      });

    renderSection();

    await waitFor(() => {
      expect(screen.getByText("4,5")).toBeInTheDocument();
      expect(screen.getByText("2 đánh giá")).toBeInTheDocument();
      expect(screen.getByText("Nguyễn Minh")).toBeInTheDocument();
      expect(screen.getByText("Đã mua hàng")).toBeInTheDocument();
      expect(screen.getByText("Màu: Đen · Size: L")).toBeInTheDocument();
      expect(
        screen.getByText("Chất liệu rất ổn, giao nhanh."),
      ).toBeInTheDocument();
    });

    // Cursor load more
    await user.click(screen.getByRole("button", { name: "Xem thêm đánh giá" }));

    await waitFor(() => {
      expect(screen.getByText("Trần Lan")).toBeInTheDocument();
    });
    expect(reviewService.getProductReviews).toHaveBeenNthCalledWith(
      2,
      "prod_1",
      expect.objectContaining({ cursor: "cursor_page_2" }),
      expect.any(Object),
    );

    // Star filter to empty filtered state
    await user.click(screen.getByRole("button", { name: /3 sao/ }));

    await waitFor(() => {
      expect(
        screen.getByText("Chưa có đánh giá 3 sao nào."),
      ).toBeInTheDocument();
    });
    expect(reviewService.getProductReviews).toHaveBeenNthCalledWith(
      3,
      "prod_1",
      expect.objectContaining({ rating: 3 }),
      expect.any(Object),
    );
  });

  it("keeps summary and previous reviews visible smoothly while switching rating filter", async () => {
    const user = userEvent.setup();
    let resolveFiltered!: (
      value: Awaited<ReturnType<typeof reviewService.getProductReviews>>,
    ) => void;

    vi.mocked(reviewService.getProductReviews)
      .mockResolvedValueOnce({
        summary: {
          ratingAvg: 4.5,
          reviewCount: 2,
          breakdown: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 },
        },
        items: [
          {
            id: "rev_1",
            productId: "prod_1",
            authorName: "Nguyễn Minh",
            variantLabel: null,
            rating: 5,
            comment: "Sản phẩm tốt.",
            verifiedPurchase: true,
            createdAt: "2026-12-06T01:00:00.000Z",
          },
        ],
        meta: { hasMore: false, nextCursor: null },
      })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFiltered = resolve;
          }),
      );

    renderSection();

    await waitFor(() => {
      expect(screen.getByText("Nguyễn Minh")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /3 sao/ }));

    // Summary & previous item remain mounted (no skeleton flash) while transition dims list
    expect(screen.getByText("4,5")).toBeInTheDocument();
    expect(screen.getByText("Nguyễn Minh")).toBeInTheDocument();
    expect(
      screen.getByText("Nguyễn Minh").closest("[aria-busy='true']"),
    ).toBeInTheDocument();

    resolveFiltered({
      summary: {
        ratingAvg: 4.5,
        reviewCount: 2,
        breakdown: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 },
      },
      items: [],
      meta: { hasMore: false, nextCursor: null },
    });

    await waitFor(() => {
      expect(
        screen.getByText("Chưa có đánh giá 3 sao nào."),
      ).toBeInTheDocument();
    });
  });
});
