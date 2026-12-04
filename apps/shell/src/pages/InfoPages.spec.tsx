import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthContext } from "@/features/auth/auth-context.ts";
import { AI_ASSISTANT_OPEN_EVENT } from "@/features/ai-assistant";
import { supportService } from "@/services/support.service.ts";
import { STORE_INFO, STORE_ROUTES } from "@/constants/store-info.ts";
import { ReturnsPolicyPage } from "./ReturnsPolicyPage.tsx";
import { PaymentMethodsPage } from "./PaymentMethodsPage.tsx";
import { ContactPage } from "./ContactPage.tsx";

function LocationTracker() {
  const location = useLocation();
  return (
    <div data-testid="location-tracker">
      {location.pathname + location.search}
    </div>
  );
}

function renderWithAuth(
  ui: React.ReactElement,
  status: "guest" | "checking" | "signedIn" = "guest",
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider
        value={{
          status,
          user:
            status === "signedIn"
              ? ({ id: "u1", displayName: "Minh Anh" } as never)
              : null,
          login: vi.fn(),
          logout: vi.fn(),
        }}
      >
        <MemoryRouter initialEntries={["/"]}>
          {ui}
          <Routes>
            <Route path="*" element={<LocationTracker />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

describe("Storefront Info & Policy Pages", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders ReturnsPolicyPage sections, 7-day rules, refund table, FAQ, and quick CTAs", () => {
    renderWithAuth(<ReturnsPolicyPage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Chính sách đổi trả & hoàn tiền",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Được hỗ trợ đổi trả")).toBeInTheDocument();
    expect(screen.getByText("Không áp dụng đổi trả")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "2. Quy trình đổi trả 4 bước",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "3. Thời gian hoàn tiền",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Tạo phiếu hỗ trợ" }),
    ).toHaveAttribute("href", STORE_ROUTES.SUPPORT);
    expect(
      screen.getByRole("link", { name: "Xem đơn hàng của tôi" }),
    ).toHaveAttribute("href", STORE_ROUTES.ORDERS);
  });

  it("renders PaymentMethodsPage with VietQR/PayOS, COD, and protection mechanisms", () => {
    renderWithAuth(<PaymentMethodsPage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Phương thức thanh toán",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Thanh toán trực tuyến (VietQR / PayOS)"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Thanh toán khi nhận hàng (COD)"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Giữ hàng 15 phút khi thanh toán"),
    ).toBeInTheDocument();
    expect(screen.getByText("Chống trừ tiền hai lần")).toBeInTheDocument();
  });

  it("renders ContactPage for guests with login returnTo link, store info, and live AI open trigger", async () => {
    const user = userEvent.setup();
    const openSpy = vi.fn();
    window.addEventListener(AI_ASSISTANT_OPEN_EVENT, openSpy);

    try {
      renderWithAuth(<ContactPage />, "guest");

      expect(
        screen.getByRole("heading", { level: 1, name: "Liên hệ với Ecom" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: STORE_INFO.hotlineDisplay }),
      ).toHaveAttribute("href", STORE_INFO.hotlineHref);
      expect(
        screen.getByRole("link", { name: STORE_INFO.supportEmail }),
      ).toHaveAttribute("href", STORE_INFO.supportEmailHref);
      expect(
        screen.getByRole("link", { name: "Đăng nhập ngay" }),
      ).toHaveAttribute("href", "/login?returnTo=%2Fcontact");

      await user.click(screen.getByRole("button", { name: "Mở Trợ lý AI" }));
      expect(openSpy).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener(AI_ASSISTANT_OPEN_EVENT, openSpy);
    }
  });

  it("embeds SupportTicketForm on ContactPage for signed-in users and redirects after creation", async () => {
    const user = userEvent.setup();
    const createSpy = vi
      .spyOn(supportService, "createTicket")
      .mockResolvedValue({
        data: {
          id: "tkt-99",
          ticketCode: "TK-99X",
          subject: "Hỏi về bảo hành",
        },
        replayed: false,
      } as never);

    renderWithAuth(<ContactPage />, "signedIn");

    await user.type(
      screen.getByLabelText("Tiêu đề vấn đề"),
      "Hỏi về bảo hành sản phẩm",
    );
    await user.type(
      screen.getByLabelText("Mô tả chi tiết"),
      "Tôi muốn kiểm tra thời hạn bảo hành cho đơn hàng gần nhất.",
    );
    await user.click(
      screen.getByRole("button", { name: "Gửi yêu cầu hỗ trợ" }),
    );

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId("location-tracker").textContent).toBe(
        "/account/support/tkt-99",
      );
    });
  });
});
