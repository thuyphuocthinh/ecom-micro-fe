import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { api } from "@ecom/api";
import { AuthContext, type AuthContextValue } from "@/features/auth";
import type { UserProfile, OrderDetail } from "@/types";
import { OrderDetailPage } from "./OrderDetailPage.tsx";

const mockUser: UserProfile = {
  id: "u-123",
  email: "customer@example.com",
  displayName: "Nguyễn Văn A",
  role: "CUSTOMER",
  avatarUrl: null,
  hasPassword: true,
  googleLinked: false,
  createdAt: "2026-10-14T08:00:00.000Z",
};

const mockOrderDetail: OrderDetail = {
  id: "b27c91d0-0000-0000-0000-000000000001",
  status: "CONFIRMED",
  paymentMethod: "ONLINE",
  paymentStatus: "PAID",
  subtotal: 4929000,
  shippingFee: 0,
  total: 4929000,
  items: [
    {
      skuId: "sku-1",
      productName: "Tai nghe không dây Aero 2",
      thumbnail: null,
      quantity: 1,
      price: 3990000,
      unitPrice: 3990000,
    },
    {
      skuId: "sku-2",
      productName: "Áo thun cotton",
      thumbnail: null,
      quantity: 1,
      price: 249000,
      unitPrice: 249000,
    },
    {
      skuId: "sku-3",
      productName: "Sạc nhanh GaN 65W",
      thumbnail: null,
      quantity: 1,
      price: 690000,
      unitPrice: 690000,
    },
  ],
  shippingAddress: {
    recipientName: "Nguyễn Văn A",
    phone: "0901234567",
    street: "12 Đường Thử",
    wardName: "Phường Thử Nghiệm",
    districtName: "Quận Thử Nghiệm",
    provinceName: "TP. Hồ Chí Minh",
  },
  timeline: {
    confirmedAt: "2026-10-11T10:05:00.000Z",
  },
  payments: [
    {
      id: "pay-1",
      attemptNumber: 1,
      status: "SUCCESS",
      createdAt: "2026-10-11T10:05:00.000Z",
    },
  ],
  createdAt: "2026-10-11T10:05:00.000Z",
  updatedAt: "2026-10-11T10:05:00.000Z",
};

function createAuthContext(): AuthContextValue {
  return {
    status: "signedIn",
    user: mockUser,
    login: vi.fn(),
    logout: vi.fn(),
  };
}

function renderOrderDetailPage(orderId = mockOrderDetail.id) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={createAuthContext()}>
        <MemoryRouter initialEntries={[`/account/orders/${orderId}`]}>
          <Routes>
            <Route path="/account/orders/:id" element={<OrderDetailPage />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

describe("OrderDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders order detail with breadcrumb, timeline, items, shipping and payment info", async () => {
    vi.spyOn(api, "get").mockResolvedValue(mockOrderDetail as never);

    renderOrderDetailPage();

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Đơn #B27C91D0/i }),
      ).toBeInTheDocument();
      expect(screen.getByText("Hành trình đơn hàng")).toBeInTheDocument();
      expect(screen.getByText("Tai nghe không dây Aero 2")).toBeInTheDocument();
      expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
      expect(screen.getByText("0901234567")).toBeInTheDocument();
      expect(screen.getByText("Thanh toán trực tuyến")).toBeInTheDocument();
    });

    expect(
      screen.getByRole("link", { name: "Đơn hàng của tôi" }),
    ).toBeInTheDocument();
  });

  it("renders not found state when API returns error", async () => {
    vi.spyOn(api, "get").mockRejectedValue(new Error("Not found"));

    renderOrderDetailPage("unknown-id");

    await waitFor(() => {
      expect(screen.getByText("Không tìm thấy đơn hàng")).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Quay lại danh sách đơn hàng" }),
      ).toBeInTheDocument();
    });
  });

  it("renders cancelled banner when order is cancelled", async () => {
    const cancelledDetail: OrderDetail = {
      ...mockOrderDetail,
      status: "CANCELLED",
      paymentStatus: "REFUNDED",
    };
    vi.spyOn(api, "get").mockResolvedValue(cancelledDetail as never);

    renderOrderDetailPage();

    await waitFor(() => {
      expect(screen.getByText("Đơn hàng đã được huỷ")).toBeInTheDocument();
    });
  });

  it("does not show refunded copy when a COD order is cancelled", async () => {
    const codCancelled: OrderDetail = {
      ...mockOrderDetail,
      status: "CANCELLED",
      paymentMethod: "COD",
      paymentStatus: "NOT_REQUIRED",
      payments: [],
      timeline: {},
    };
    vi.spyOn(api, "get").mockResolvedValue(codCancelled as never);

    renderOrderDetailPage();

    await waitFor(() => {
      expect(screen.getByText("Không thu tiền")).toBeInTheDocument();
      expect(screen.queryByText("Đã hoàn tiền")).not.toBeInTheDocument();
      expect(screen.queryByText(/hoàn lại/i)).not.toBeInTheDocument();
    });
  });

  it("cancels an order through the modal", async () => {
    const user = userEvent.setup();
    vi.spyOn(api, "get").mockResolvedValue(mockOrderDetail as never);
    const postSpy = vi
      .spyOn(api, "post")
      .mockResolvedValue({ success: true } as never);

    renderOrderDetailPage();

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Đơn #B27C91D0/i }),
      ).toBeInTheDocument();
    });

    const cancelBtn = screen.getByRole("button", { name: "Huỷ đơn" });
    await user.click(cancelBtn);

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toBeInTheDocument();

    const confirmBtn = screen
      .getAllByRole("button", { name: "Huỷ đơn" })
      .find((btn) => btn.closest('[role="alertdialog"]'));
    await user.click(confirmBtn!);

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/orders/{id}/cancel", {
        params: { id: mockOrderDetail.id },
      });
    });
  });

  it("renders order detail with voucher discount row and derived free shipping (AC-11)", async () => {
    const voucherOrder: OrderDetail = {
      ...mockOrderDetail,
      shippingFee: undefined,
      subtotal: 5000000,
      discountAmount: 100000,
      voucherCode: "VIP100K",
      total: 4900000,
    };
    vi.spyOn(api, "get").mockResolvedValue(voucherOrder as never);

    renderOrderDetailPage();

    await waitFor(() => {
      expect(screen.getByText("Tạm tính")).toBeInTheDocument();
      expect(screen.getByText("5.000.000 ₫")).toBeInTheDocument();
      expect(screen.getByText("Mã giảm giá (VIP100K)")).toBeInTheDocument();
      const discountValue = screen.getByText("−100.000 ₫");
      expect(discountValue).toBeInTheDocument();
      expect(discountValue).toHaveClass("text-ok");
      expect(screen.getByText("Miễn phí")).toBeInTheDocument();
      expect(screen.getByText("4.900.000 ₫")).toBeInTheDocument();
    });
  });

  it("derives non-zero shipping fee correctly when voucher is applied (AC-11)", async () => {
    const voucherOrder: OrderDetail = {
      ...mockOrderDetail,
      shippingFee: undefined,
      subtotal: 5000000,
      discountAmount: 100000,
      voucherCode: "VIP100K",
      total: 4930000,
    };
    vi.spyOn(api, "get").mockResolvedValue(voucherOrder as never);

    renderOrderDetailPage();

    await waitFor(() => {
      expect(screen.getByText("30.000 ₫")).toBeInTheDocument();
      expect(screen.queryByText("Miễn phí")).not.toBeInTheDocument();
    });
  });

  it("does not fetch review status or render Đánh giá button when order is not DELIVERED", async () => {
    const getSpy = vi
      .spyOn(api, "get")
      .mockResolvedValue(mockOrderDetail as never);

    renderOrderDetailPage();

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Đơn #B27C91D0/i }),
      ).toBeInTheDocument();
    });

    expect(getSpy).not.toHaveBeenCalledWith(
      "/reviews/orders/{orderId}",
      expect.anything(),
    );
    expect(
      screen.queryByRole("button", { name: "Đánh giá" }),
    ).not.toBeInTheDocument();
  });

  it("shows review status on DELIVERED orders and submits a quick star-only review", async () => {
    const user = userEvent.setup();
    const deliveredOrder: OrderDetail = {
      ...mockOrderDetail,
      status: "DELIVERED",
    };

    vi.spyOn(api, "get").mockImplementation(async (path) => {
      if (path === "/reviews/orders/{orderId}") {
        return {
          data: {
            orderId: deliveredOrder.id,
            orderStatus: "DELIVERED",
            items: [
              { skuId: "sku-1", reviewed: false, review: null },
              {
                skuId: "sku-2",
                reviewed: true,
                review: {
                  id: "rev_99",
                  productId: "prod_2",
                  authorName: "Nguyễn Văn A",
                  variantLabel: null,
                  rating: 5,
                  comment: null,
                  verifiedPurchase: true,
                  createdAt: "2026-12-06T01:00:00.000Z",
                },
              },
              { skuId: "sku-3", reviewed: false, review: null },
            ],
          },
          replayed: false,
        } as never;
      }
      return deliveredOrder as never;
    });

    const postSpy = vi.spyOn(api, "post").mockResolvedValue({
      data: {
        review: {
          id: "rev_100",
          productId: "prod_1",
          authorName: "Nguyễn Văn A",
          variantLabel: null,
          rating: 4,
          comment: null,
          verifiedPurchase: true,
          createdAt: "2026-12-06T02:00:00.000Z",
        },
        ratingAvg: 4,
        reviewCount: 1,
      },
      replayed: false,
    } as never);

    renderOrderDetailPage();

    await waitFor(() => {
      expect(screen.getByText("Đã đánh giá · 5★")).toBeInTheDocument();
    });

    const reviewButtons = screen.getAllByRole("button", { name: "Đánh giá" });
    expect(reviewButtons).toHaveLength(2);
    await user.click(reviewButtons[0]);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /4 sao/ }));
    await user.click(screen.getByRole("button", { name: "Gửi đánh giá" }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith("/reviews", {
        body: {
          orderId: deliveredOrder.id,
          skuId: "sku-1",
          rating: 4,
          comment: undefined,
        },
      });
    });
  });
});
