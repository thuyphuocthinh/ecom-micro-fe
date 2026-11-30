import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { toast } from "sonner";
import { api, ApiError } from "@ecom/api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FacebookAuthButton } from "./FacebookAuthButton.tsx";
import { AuthContext, type AuthContextValue } from "./auth-context.ts";
import * as oauthPopup from "@/utils/oauth-popup.ts";

vi.mock("sonner", () => ({
  toast: {
    info: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockLogin = vi.fn();

function LocationProbe() {
  const location = useLocation();
  return (
    <div data-testid="location-probe">
      {location.pathname + location.search}
    </div>
  );
}

function renderFacebookAuthButton({
  returnTo,
  context = "signin",
  initialEntry = "/login",
}: {
  returnTo?: string;
  context?: "signin" | "signup";
  initialEntry?: string;
} = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const authValue: AuthContextValue = {
    status: "guest",
    user: null,
    cartCount: 0,
    login: mockLogin,
    logout: vi.fn(),
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <FacebookAuthButton returnTo={returnTo} context={context} />
          <LocationProbe />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

describe("FacebookAuthButton (AC-36, AC-42, AC-43, AC-44, AC-45, AC-46, AC-47)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    mockLogin.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("always renders button without Facebook SDK even when VITE_FACEBOOK_APP_ID is empty (AC-36, AC-42, AC-45)", () => {
    vi.stubEnv("VITE_FACEBOOK_APP_ID", "");
    renderFacebookAuthButton({ context: "signin" });

    const button = screen.getByTestId("facebook-auth-button");
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent("Tiếp tục với Facebook");
    expect(button).not.toBeDisabled();
    expect(
      document.querySelector('script[src*="connect.facebook.net"]'),
    ).toBeNull();
  });

  it("renders signup label when context is signup (AC-42)", () => {
    renderFacebookAuthButton({ context: "signup" });
    expect(screen.getByTestId("facebook-auth-button")).toHaveTextContent(
      "Đăng ký với Facebook",
    );
  });

  it("disables button with loading state while exchanging code with backend (AC-44)", async () => {
    const user = userEvent.setup();
    vi.spyOn(oauthPopup, "openOAuthPopup").mockResolvedValueOnce({
      status: "success",
      code: "fb-code-pending",
    });
    let resolveExchange!: (value: unknown) => void;
    vi.spyOn(api, "post").mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveExchange = resolve;
        }) as never,
    );

    renderFacebookAuthButton();
    const button = screen.getByTestId("facebook-auth-button");

    await user.click(button);

    await waitFor(() => {
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute("aria-busy", "true");
    });

    resolveExchange({
      data: {
        accessToken: "at-fb-done",
        refreshToken: "rt-fb-done",
        isNewUser: false,
      },
    });

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalled();
    });
  });

  it("exchanges code, logs in, toasts success, and navigates to returnTo (AC-43, AC-47)", async () => {
    const user = userEvent.setup();
    const popupSpy = vi
      .spyOn(oauthPopup, "openOAuthPopup")
      .mockResolvedValueOnce({ status: "success", code: "fb-code-1" });
    const postSpy = vi.spyOn(api, "post").mockResolvedValueOnce({
      data: {
        accessToken: "at-fb-1",
        refreshToken: "rt-fb-1",
        isNewUser: false,
      },
    } as never);

    renderFacebookAuthButton({ returnTo: "/checkout" });
    await user.click(screen.getByTestId("facebook-auth-button"));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        accessToken: "at-fb-1",
        refreshToken: "rt-fb-1",
      });
    });

    expect(popupSpy).toHaveBeenCalledWith("facebook");
    expect(postSpy).toHaveBeenCalledWith("/auth/oauth/exchange", {
      body: { code: "fb-code-1" },
    });
    expect(toast.success).toHaveBeenCalledWith("Đăng nhập thành công!");
    expect(screen.getByTestId("location-probe")).toHaveTextContent("/checkout");
  });

  it("shows welcome toast when Facebook creates new account (AC-38)", async () => {
    const user = userEvent.setup();
    vi.spyOn(oauthPopup, "openOAuthPopup").mockResolvedValueOnce({
      status: "success",
      code: "fb-code-new",
    });
    vi.spyOn(api, "post").mockResolvedValueOnce({
      data: {
        accessToken: "at-fb-new",
        refreshToken: "rt-fb-new",
        isNewUser: true,
      },
    } as never);

    renderFacebookAuthButton({ returnTo: "/account" });
    await user.click(screen.getByTestId("facebook-auth-button"));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "Chào mừng bạn gia nhập Ecom!",
      );
    });
    expect(screen.getByTestId("location-probe")).toHaveTextContent("/account");
  });

  it("handles user cancelling popup without error toast (AC-46)", async () => {
    const user = userEvent.setup();
    vi.spyOn(oauthPopup, "openOAuthPopup").mockResolvedValueOnce({
      status: "cancelled",
    });
    const postSpy = vi.spyOn(api, "post");

    renderFacebookAuthButton();
    const button = screen.getByTestId("facebook-auth-button");
    await user.click(button);

    await waitFor(() => {
      expect(button).not.toBeDisabled();
    });
    expect(postSpy).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("shows unavailable toast when backend returns oauth_unavailable (AC-41, AC-45)", async () => {
    const user = userEvent.setup();
    vi.spyOn(oauthPopup, "openOAuthPopup").mockResolvedValueOnce({
      status: "error",
      error: "oauth_unavailable",
    });

    renderFacebookAuthButton();
    await user.click(screen.getByTestId("facebook-auth-button"));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Dịch vụ đăng nhập tạm thời gián đoạn. Vui lòng thử lại sau.",
      );
    });
  });

  it("recovers cleanly when /auth/oauth/exchange fails with ApiError (AC-40)", async () => {
    const user = userEvent.setup();
    vi.spyOn(oauthPopup, "openOAuthPopup").mockResolvedValueOnce({
      status: "success",
      code: "fb-bad-code",
    });
    vi.spyOn(api, "post").mockRejectedValueOnce(
      new ApiError({
        status: 401,
        code: "AUTH-014",
        message: "Invalid OAuth code",
      }),
    );

    renderFacebookAuthButton();
    const button = screen.getByTestId("facebook-auth-button");
    await user.click(button);

    await waitFor(() => {
      expect(button).not.toBeDisabled();
    });
    expect(mockLogin).not.toHaveBeenCalled();
  });
});
