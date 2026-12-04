import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import { AuthContext, type AuthContextValue } from "@/features/auth";
import { AccountLayout } from "@/layouts/AccountLayout.tsx";
import { voucherService } from "@/services/voucher.service.ts";
import type { VoucherListItem } from "@/types";
import { VouchersPage } from "./VouchersPage.tsx";

const sampleVouchers: VoucherListItem[] = [
  {
    code: "SALE20",
    name: "Giảm giá mùa lễ hội",
    discountType: "PERCENTAGE",
    value: 20,
    maxDiscount: 50000,
    minOrderValue: 200000,
    endsAt: "2026-12-31T23:59:59.000Z",
    usable: true,
    reason: null,
    discountAmount: 50000,
  },
  {
    code: "GIAM50K",
    name: "Ưu đãi đơn lớn",
    discountType: "FIXED_AMOUNT",
    value: 50000,
    maxDiscount: null,
    minOrderValue: 500000,
    endsAt: "2026-12-25T23:59:59.000Z",
    usable: false,
    reason: "BELOW_MINIMUM",
    discountAmount: null,
  },
];

function renderVouchersRoute(initialUrl = "/account/vouchers") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const authValue: AuthContextValue = {
    status: "signedIn",
    user: {
      id: "u_1",
      displayName: "Nguyễn Văn A",
      email: "a@ecom.vn",
      role: "CUSTOMER",
    },
    login: vi.fn(),
    logout: vi.fn(),
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={[initialUrl]}>
          <Routes>
            <Route path="/account" element={<AccountLayout />}>
              <Route path="vouchers" element={<VouchersPage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("VouchersPage (AC-6)", () => {
  it("shows loading, error + retry, and empty state inside AccountLayout", async () => {
    const user = userEvent.setup();
    let rejectFirst!: (err: Error) => void;
    vi.spyOn(voucherService, "getVouchers")
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectFirst = reject;
          }) as never,
      )
      .mockResolvedValueOnce({ data: [], replayed: false });

    renderVouchersRoute();

    expect(screen.getByRole("link", { name: "Kho voucher" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    expect(
      screen.getByRole("status", { name: "Đang tải danh sách voucher" }),
    ).toBeInTheDocument();

    rejectFirst(new Error("Server error"));
    expect(
      await screen.findByText(/Không thể tải danh sách voucher/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(
      await screen.findByText("Hiện chưa có mã giảm giá nào khả dụng"),
    ).toBeInTheDocument();
  });

  it("highlights voucher matching ?code= query param and copies voucher code", async () => {
    const user = userEvent.setup();
    vi.spyOn(voucherService, "getVouchers").mockResolvedValue({
      data: sampleVouchers,
      replayed: false,
    });
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });
    const toastSpy = vi.spyOn(toast, "success").mockImplementation(() => "t-1");

    renderVouchersRoute("/account/vouchers?code=sale20");

    expect(await screen.findByText("Từ thông báo")).toBeInTheDocument();
    const saleCard = screen
      .getByText("Giảm giá mùa lễ hội")
      .closest("[data-highlighted='true']");
    expect(saleCard).toBeInTheDocument();
    expect(
      screen.getByText("Chưa đạt giá trị đơn tối thiểu"),
    ).toBeInTheDocument();

    const copyButtons = screen.getAllByRole("button", { name: "Sao chép mã" });
    await user.click(copyButtons[0]);

    expect(writeTextMock).toHaveBeenCalledWith("SALE20");
    expect(toastSpy).toHaveBeenCalledWith("Đã sao chép mã SALE20");
  });
});
