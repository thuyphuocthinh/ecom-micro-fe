import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { session } from "@ecom/api";
import { catalogService } from "@/services/catalog.service.ts";
import { cartService } from "@/services/cart.service.ts";
import { GUEST_CART_STORAGE_KEY } from "@/utils/cart.ts";
import { Header } from "./Header.tsx";
import {
  AuthContext,
  type AuthContextValue,
} from "@/features/auth/auth-context.ts";

function renderHeader(authValue: Partial<AuthContextValue>, initialUrl = "/") {
  const fullValue: AuthContextValue = {
    status: "guest",
    user: null,
    login: vi.fn(),
    logout: vi.fn(),
    ...authValue,
  };

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={fullValue}>
        <MemoryRouter initialEntries={[initialUrl]}>
          <Header />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
  session.clear();
  localStorage.clear();
  // The header asks the API for the categories of its second row: here there are none
  vi.spyOn(catalogService, "getCategories").mockResolvedValue([]);
});

describe("Header (AC-18, AC-20, AC-21)", () => {
  it("shows skeleton loader while checking session (AC-18)", () => {
    renderHeader({ status: "checking" });
    expect(screen.getByTestId("auth-skeleton")).toBeInTheDocument();
    expect(screen.queryByText("Đăng nhập")).not.toBeInTheDocument();
    expect(screen.queryByText("Đơn hàng")).not.toBeInTheDocument();
  });

  it("shows login link when guest (AC-20)", () => {
    renderHeader({ status: "guest" });
    expect(screen.getByText("Đăng nhập")).toBeInTheDocument();
    expect(screen.queryByText("Đơn hàng")).not.toBeInTheDocument();
  });

  it("shows user name, avatar, and opens dropdown with profile, orders, addresses, and logout (AC-20)", async () => {
    const user = userEvent.setup();
    const logout = vi.fn();
    renderHeader({
      status: "signedIn",
      user: {
        id: "u-1",
        displayName: "Nguyễn Văn A",
        email: "a@ecom.vn",
        role: "CUSTOMER",
      },
      logout,
    });

    expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.getByText("A")).toBeInTheDocument(); // Initial avatar
    expect(screen.queryByText("Đăng nhập")).not.toBeInTheDocument();

    // Menu should be closed initially
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    // Open dropdown menu
    const accountBtn = screen.getByRole("button", {
      name: /tài khoản của nguyễn văn a/i,
    });
    await user.click(accountBtn);

    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(screen.getByText("Hồ sơ của tôi")).toBeInTheDocument();
    expect(screen.getByText("Đơn hàng của tôi")).toBeInTheDocument();
    expect(screen.queryByText("Sổ địa chỉ")).not.toBeInTheDocument();
    expect(screen.getByText("Đăng xuất")).toBeInTheDocument();

    // Click logout calls logout
    await user.click(screen.getByText("Đăng xuất"));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it("renders user avatar image when avatarUrl is provided", () => {
    renderHeader({
      status: "signedIn",
      user: {
        id: "u-1",
        displayName: "Nguyễn Văn A",
        email: "a@ecom.vn",
        role: "CUSTOMER",
        avatarUrl: "https://example.com/avatar.jpg",
      },
    });

    const img = screen.getByRole("img", { name: "Nguyễn Văn A" });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "https://example.com/avatar.jpg");
    expect(screen.queryByText("A")).not.toBeInTheDocument();
  });

  it("shows the line count of the server cart for a login (AC-21)", async () => {
    session.set({ accessToken: "a", refreshToken: "r" });
    vi.spyOn(cartService, "getCart").mockResolvedValue({
      data: { lineCount: 3 },
    } as never);

    renderHeader({ status: "signedIn" });

    expect(await screen.findByText("3")).toBeInTheDocument();
    expect(screen.getByLabelText("Giỏ hàng, 3 sản phẩm")).toBeInTheDocument();
  });

  it("counts the cart kept in the browser for a guest, without asking the server (AC-21)", () => {
    localStorage.setItem(
      GUEST_CART_STORAGE_KEY,
      JSON.stringify([
        { skuId: "A", quantity: 1 },
        { skuId: "B", quantity: 2 },
      ]),
    );
    const getCart = vi.spyOn(cartService, "getCart");

    renderHeader({ status: "guest" });

    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByLabelText("Giỏ hàng, 2 sản phẩm")).toBeInTheDocument();
    expect(getCart).not.toHaveBeenCalled();
  });

  it("hides cart badge when the cart is empty", async () => {
    session.set({ accessToken: "a", refreshToken: "r" });
    const getCart = vi.spyOn(cartService, "getCart").mockResolvedValue({
      data: { lineCount: 0 },
    } as never);

    renderHeader({ status: "signedIn" });

    await waitFor(() => expect(getCart).toHaveBeenCalled());
    expect(screen.queryByText("0")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Giỏ hàng, đang trống")).toBeInTheDocument();
  });

  it("synchronizes search input with url search parameter q when on /search", () => {
    renderHeader({}, "/search?q=m%C3%A1y%20t%C3%ADnh");
    const input = screen.getByRole("searchbox", { name: "Tìm sản phẩm" });
    expect(input).toHaveValue("máy tính");
  });

  it("leaves search input empty when not on /search even if q parameter is present", () => {
    renderHeader({}, "/?q=máy tính");
    const input = screen.getByRole("searchbox", { name: "Tìm sản phẩm" });
    expect(input).toHaveValue("");
  });

  it("renders the HeaderSearch component", () => {
    renderHeader({});
    expect(
      screen.getByRole("searchbox", { name: "Tìm sản phẩm" }),
    ).toBeInTheDocument();
  });
});
