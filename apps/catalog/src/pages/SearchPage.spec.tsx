import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route, useLocation } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SearchPage } from "./SearchPage.tsx";
import { productService } from "@/services/product.service.ts";
import { categoryService } from "@/services/category.service.ts";
import { cartService } from "@/services/cart.service.ts";
import { session } from "@ecom/api";
import type { Product, Category, CategoryFacet } from "@/types";

vi.mock("@/services/product.service.ts", () => ({
  productService: {
    getProducts: vi.fn(),
    getProductFacets: vi.fn(),
  },
}));

vi.mock("@/services/category.service.ts", () => ({
  categoryService: {
    getCategories: vi.fn(),
    getCategoryById: vi.fn(),
  },
}));

const mockCategories: Category[] = [
  { id: "cat-phones", name: "Điện thoại", slug: "dien-thoai" },
  { id: "cat-laptops", name: "Laptop", slug: "laptop" },
];

const mockFacets: CategoryFacet[] = [
  { categoryId: "cat-phones", name: "Điện thoại", count: 12 },
  { categoryId: "cat-laptops", name: "Laptop", count: 5 },
];

const mockProducts: Product[] = [
  {
    id: "prod-1",
    categoryId: "cat-phones",
    name: "iPhone 15 Pro Max",
    description: "Apple flagship titanium",
    thumbnail: "https://example.com/iphone.jpg",
    status: "PUBLISHED",
    minPrice: 30000000,
    onSale: true,
    discountPercent: 10,
    inStock: true,
    createdAt: "2026-10-14T00:00:00Z",
    updatedAt: "2026-10-14T00:00:00Z",
    skus: [
      {
        id: "sku-1",
        productId: "prod-1",
        code: "IP15-256",
        name: "256GB Natural",
        price: 30000000,
        originalPrice: 33000000,
        inStock: true,
      },
    ],
  },
  {
    id: "prod-2",
    categoryId: "cat-laptops",
    name: "MacBook Air M3",
    description: "Apple M3 15-inch",
    thumbnail: "https://example.com/macbook.jpg",
    status: "PUBLISHED",
    minPrice: 28000000,
    onSale: false,
    discountPercent: 0,
    inStock: true,
    createdAt: "2026-10-14T01:00:00Z",
    updatedAt: "2026-10-14T01:00:00Z",
    skus: [
      {
        id: "sku-2",
        productId: "prod-2",
        code: "MBA-15",
        name: "512GB Midnight",
        price: 28000000,
        inStock: true,
      },
    ],
  },
];

function LocationTracker() {
  const location = useLocation();
  return <div data-testid="location-search">{location.search}</div>;
}

function renderSearchPage(initialUrl = "/search") {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialUrl]}>
        <Routes>
          <Route
            path="/search"
            element={
              <>
                <SearchPage />
                <LocationTracker />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("SearchPage Integration (AC-1 to AC-9)", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(categoryService.getCategories).mockResolvedValue({
      data: mockCategories,
    });
    vi.mocked(categoryService.getCategoryById).mockResolvedValue({
      data: null as unknown as Category,
    });
    vi.mocked(productService.getProductFacets).mockResolvedValue(mockFacets);
    vi.mocked(productService.getProducts).mockResolvedValue({
      data: mockProducts,
      meta: {
        page: 1,
        limit: 12,
        hasMore: false,
        total: 2,
      },
      replayed: false,
    });
  });

  it("renders header, total products count, facets and product cards (AC-1, AC-2, AC-3)", async () => {
    renderSearchPage();

    // Check title and count
    expect(
      screen.getByRole("heading", { level: 1, name: "Tất cả sản phẩm" }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("2 sản phẩm")).toBeInTheDocument();
    });

    // Check products rendered
    expect(screen.getByText("iPhone 15 Pro Max")).toBeInTheDocument();
    expect(screen.getByText("MacBook Air M3")).toBeInTheDocument();

    // Check category facets rendered
    expect(screen.getAllByText("Điện thoại").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Laptop").length).toBeGreaterThanOrEqual(1);
  });

  it("updates URL when a category facet is clicked (AC-3)", async () => {
    const user = userEvent.setup();
    renderSearchPage();

    await waitFor(() => {
      expect(screen.getByText("iPhone 15 Pro Max")).toBeInTheDocument();
      expect(
        screen.getAllByRole("checkbox", { name: /Điện thoại/i }).length,
      ).toBeGreaterThanOrEqual(1);
    });

    // Find category checkbox in sidebar
    const phoneCheckboxes = screen.getAllByRole("checkbox", {
      name: /Điện thoại/i,
    });
    await user.click(phoneCheckboxes[0]);

    // Check that URL updated with category param
    expect(screen.getByTestId("location-search")).toHaveTextContent(
      "category=cat-phones",
    );
  });

  it("validates price range and updates URL on apply, clears price on clear (AC-4)", async () => {
    const user = userEvent.setup();
    renderSearchPage();

    await waitFor(() => {
      expect(screen.getByText("iPhone 15 Pro Max")).toBeInTheDocument();
    });

    const minInputs = screen.getAllByPlaceholderText("Từ ₫");
    const maxInputs = screen.getAllByPlaceholderText("Đến ₫");
    const applyButtons = screen.getAllByRole("button", { name: "Áp dụng giá" });

    // Test invalid price (min > max)
    await user.clear(minInputs[0]);
    await user.type(minInputs[0], "50000000");
    await user.clear(maxInputs[0]);
    await user.type(maxInputs[0], "10000000");
    await user.click(applyButtons[0]);

    expect(
      screen.getByText("Giá tối thiểu phải nhỏ hơn hoặc bằng giá tối đa"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("location-search")).not.toHaveTextContent(
      "minPrice",
    );

    // Test valid price (10M to 30M)
    await user.clear(minInputs[0]);
    await user.type(minInputs[0], "10000000");
    await user.clear(maxInputs[0]);
    await user.type(maxInputs[0], "30000000");
    await user.click(applyButtons[0]);

    await waitFor(() => {
      expect(screen.getByTestId("location-search")).toHaveTextContent(
        "minPrice=10000000",
      );
      expect(screen.getByTestId("location-search")).toHaveTextContent(
        "maxPrice=30000000",
      );
    });

    // Test clear price
    const clearPriceBtns = screen.getAllByRole("button", { name: "Xóa" });
    await user.click(clearPriceBtns[0]);

    await waitFor(() => {
      expect(screen.getByTestId("location-search")).not.toHaveTextContent(
        "minPrice",
      );
      expect(screen.getByTestId("location-search")).not.toHaveTextContent(
        "maxPrice",
      );
    });
  });

  it("updates URL when toggling inStock and onSale filters (AC-5)", async () => {
    const user = userEvent.setup();
    renderSearchPage();

    await waitFor(() => {
      expect(screen.getByText("iPhone 15 Pro Max")).toBeInTheDocument();
    });

    const inStockCheckboxes = screen.getAllByLabelText("Chỉ sản phẩm còn hàng");
    const onSaleCheckboxes = screen.getAllByLabelText("Đang giảm giá");

    await user.click(inStockCheckboxes[0]);
    expect(screen.getByTestId("location-search")).toHaveTextContent(
      "inStock=true",
    );

    await user.click(onSaleCheckboxes[0]);
    expect(screen.getByTestId("location-search")).toHaveTextContent(
      "onSale=true",
    );
  });

  it("updates URL when changing sort option (AC-6)", async () => {
    const user = userEvent.setup();
    renderSearchPage();

    await waitFor(() => {
      expect(screen.getByText("iPhone 15 Pro Max")).toBeInTheDocument();
    });

    const sortTrigger = screen.getByLabelText("Sắp xếp:");
    await user.click(sortTrigger);
    await user.click(screen.getByRole("option", { name: "Giá thấp đến cao" }));

    expect(screen.getByTestId("location-search")).toHaveTextContent(
      "sort=price_asc",
    );
  });

  it("updates URL and active chip when toggling Từ 4 sao trở lên and selecting Đánh giá cao nhất", async () => {
    const user = userEvent.setup();
    renderSearchPage();

    await waitFor(() => {
      expect(screen.getByText("iPhone 15 Pro Max")).toBeInTheDocument();
    });

    const ratingCheckboxes = screen.getAllByLabelText("Từ 4 sao trở lên");
    await user.click(ratingCheckboxes[0]);

    expect(screen.getByTestId("location-search")).toHaveTextContent(
      "minRating=4",
    );
    expect(
      screen.getByRole("button", { name: "Bỏ lọc Từ 4 sao trở lên" }),
    ).toBeInTheDocument();

    const sortTrigger = screen.getByLabelText("Sắp xếp:");
    await user.click(sortTrigger);
    await user.click(screen.getByRole("option", { name: "Đánh giá cao nhất" }));

    expect(screen.getByTestId("location-search")).toHaveTextContent(
      "sort=rating_desc",
    );
  });

  it("renders empty state and allows resetting filters (AC-8)", async () => {
    vi.mocked(productService.getProducts).mockResolvedValueOnce({
      data: [],
      meta: {
        page: 1,
        limit: 12,
        hasMore: false,
        total: 0,
      },
      replayed: false,
    });

    const user = userEvent.setup();
    renderSearchPage("/search?category=cat-empty&minPrice=999999999");

    await waitFor(() => {
      expect(
        screen.getByText("Không tìm thấy sản phẩm phù hợp"),
      ).toBeInTheDocument();
    });

    const clearButton = screen.getByRole("button", {
      name: /xoá tất cả bộ lọc/i,
    });
    await user.click(clearButton);

    expect(screen.getByTestId("location-search")).toHaveTextContent("");
  });

  it("loads more products when clicking load more button (AC-7)", async () => {
    vi.mocked(productService.getProducts)
      .mockResolvedValueOnce({
        data: [mockProducts[0]],
        meta: {
          page: 1,
          limit: 1,
          hasMore: true,
          nextCursor: "cursor-2",
          total: 2,
        },
        replayed: false,
      })
      .mockResolvedValueOnce({
        data: [mockProducts[1]],
        meta: {
          page: 2,
          limit: 1,
          hasMore: false,
          total: 2,
        },
        replayed: false,
      });

    const user = userEvent.setup();
    renderSearchPage();

    await waitFor(() => {
      expect(screen.getByText("iPhone 15 Pro Max")).toBeInTheDocument();
    });

    const loadMoreButton = screen.getByRole("button", {
      name: "Xem thêm sản phẩm",
    });
    expect(loadMoreButton).toBeInTheDocument();

    await user.click(loadMoreButton);

    await waitFor(() => {
      expect(screen.getByText("MacBook Air M3")).toBeInTheDocument();
    });
  });

  it("opens and closes mobile filter drawer (AC-9)", async () => {
    const user = userEvent.setup();
    renderSearchPage();

    await waitFor(() => {
      expect(screen.getByText("iPhone 15 Pro Max")).toBeInTheDocument();
    });

    // Mobile filter toggle
    const filterBtn = screen.getByRole("button", { name: "Bộ lọc" });
    await user.click(filterBtn);

    // Dialog should be visible
    const dialog = screen.getByRole("dialog", { name: "Bộ lọc tìm kiếm" });
    expect(dialog).toBeInTheDocument();

    // Close button
    const closeBtn = screen.getByRole("button", { name: "Đóng bộ lọc" });
    await user.click(closeBtn);

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("dispatches custom events when adding product to cart", async () => {
    const user = userEvent.setup();
    const cartAddSpy = vi.fn();
    const cartChangedSpy = vi.fn();

    window.addEventListener("cart:add", cartAddSpy);
    window.addEventListener("cart:changed", cartChangedSpy);

    renderSearchPage();

    await waitFor(() => {
      expect(screen.getByText("iPhone 15 Pro Max")).toBeInTheDocument();
    });

    const addButtons = screen.getAllByRole("button", { name: /Thêm vào giỏ/i });
    await user.click(addButtons[0]);

    expect(cartAddSpy).toHaveBeenCalledTimes(1);
    expect(cartChangedSpy).toHaveBeenCalledTimes(1);

    window.removeEventListener("cart:add", cartAddSpy);
    window.removeEventListener("cart:changed", cartChangedSpy);
  });

  it("drops sort=relevance when removing query chip so backend does not return CAT-017", async () => {
    const user = userEvent.setup();
    renderSearchPage("/search?q=iphone&sort=relevance");

    await waitFor(() => {
      expect(screen.getByText("iPhone 15 Pro Max")).toBeInTheDocument();
    });

    const removeQueryBtn = screen.getByRole("button", {
      name: "Bỏ lọc Từ khoá: iphone",
    });
    await user.click(removeQueryBtn);

    await waitFor(() => {
      expect(screen.getByTestId("location-search")).toHaveTextContent("");
    });
    expect(screen.getByTestId("location-search")).not.toHaveTextContent(
      "sort=relevance",
    );
  });

  it("resolves child category detail, uses product.categoryName fallback, and shows cursor estimate when hasMore is true", async () => {
    const childCat: Category = {
      id: "cat-child-phones",
      name: "Điện thoại flagship",
      slug: "dien-thoai-flagship",
      parentId: "cat-phones",
    };
    vi.mocked(categoryService.getCategoryById).mockResolvedValueOnce({
      data: childCat,
    });
    vi.mocked(productService.getProducts).mockResolvedValueOnce({
      data: [
        {
          ...mockProducts[0],
          categoryId: "cat-child-phones",
          categoryName: "Điện thoại flagship",
        },
      ],
      meta: {
        hasMore: true,
        nextCursor: "next-1",
      },
      replayed: false,
    });

    renderSearchPage("/search?category=cat-child-phones");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "Điện thoại flagship" }),
      ).toBeInTheDocument();
    });

    expect(categoryService.getCategoryById).toHaveBeenCalledTimes(1);
    expect(categoryService.getCategoryById).toHaveBeenCalledWith(
      "cat-child-phones",
    );
    expect(screen.getByText("1+ sản phẩm sau khi lọc")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Bỏ lọc Điện thoại flagship" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("Điện thoại flagship").length,
    ).toBeGreaterThanOrEqual(2); // H1 + chip + card category label
  });

  it("resolves root category param by case-insensitive name without calling getCategoryById", async () => {
    renderSearchPage("/search?category=laptop");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "Laptop" }),
      ).toBeInTheDocument();
    });

    expect(categoryService.getCategoryById).not.toHaveBeenCalled();
    expect(productService.getProducts).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: "cat-laptops" }),
      expect.any(Object),
    );
  });
});

describe("SearchPage add to cart is busy while it runs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(categoryService.getCategories).mockResolvedValue({
      data: mockCategories,
    });
    vi.mocked(categoryService.getCategoryById).mockResolvedValue({
      data: null as unknown as Category,
    });
    vi.mocked(productService.getProductFacets).mockResolvedValue(mockFacets);
    vi.mocked(productService.getProducts).mockResolvedValue({
      data: mockProducts,
      meta: { page: 1, limit: 12, hasMore: false, total: 2 },
      replayed: false,
    });
    session.set({ accessToken: "access-123", refreshToken: "refresh-123" });
  });

  afterEach(() => {
    session.clear();
    vi.restoreAllMocks();
  });

  it("the button of that product shows a spinner and cannot be pressed again; the other product is free; one request is sent", async () => {
    const user = userEvent.setup();
    let finish!: () => void;
    const addItem = vi.spyOn(cartService, "addItem").mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = () => resolve({ data: {}, replayed: false } as never);
        }),
    );

    renderSearchPage();
    await screen.findByText("iPhone 15 Pro Max");
    const [first, second] = screen.getAllByRole("button", {
      name: /Thêm vào giỏ/i,
    });

    await user.click(first);
    await waitFor(() => expect(first).toBeDisabled());
    expect(first).toHaveAttribute("aria-busy", "true");
    expect(second).toBeEnabled();

    // Pressing it again (or twice at once) does not send a second request
    await user.click(first);
    expect(addItem).toHaveBeenCalledTimes(1);

    finish();
    await waitFor(() => expect(first).toBeEnabled());
    expect(first).not.toHaveAttribute("aria-busy");
  });

  it("the button is free again when the add fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(cartService, "addItem").mockRejectedValue(
      new TypeError("offline"),
    );

    renderSearchPage();
    await screen.findByText("iPhone 15 Pro Max");
    const [first] = screen.getAllByRole("button", { name: /Thêm vào giỏ/i });

    await user.click(first);

    await waitFor(() => expect(first).toBeEnabled());
  });
});
