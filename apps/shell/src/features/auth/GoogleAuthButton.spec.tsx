import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { toast } from "sonner";
import { api, ApiError } from "@ecom/api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GoogleAuthButton } from "./GoogleAuthButton.tsx";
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

function renderGoogleAuthButton({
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
          <GoogleAuthButton returnTo={returnTo} context={context} />
          <LocationProbe />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

describe("GoogleAuthButton (AC-36, AC-37, AC-38, AC-39, AC-40, AC-41, AC-44, AC-45, AC-46, AC-47)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    mockLogin.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("always renders button without third-party SDK scripts even when VITE_GOOGLE_CLIENT_ID is empty (AC-36, AC-45)", () => {
    vi.stubEnv("VITE_GOOGLE_CLIENT_ID", "");
    renderGoogleAuthButton({ context: "signin" });

    const button = screen.getByTestId("google-auth-button");
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent("Tiếp tục với Google");
    expect(button).not.toBeDisabled();
    expect(
      document.querySelector('script[src*="accounts.google.com/gsi/client"]'),
    ).toBeNull();
  });

  it("renders signup label when context is signup (AC-36)", () => {
    renderGoogleAuthButton({ context: "signup" });
    expect(screen.getByTestId("google-auth-button")).toHaveTextContent(
      "Đăng ký với Google",
    );
  });

  it("disables button with loading state while exchanging code with backend (AC-44)", async () => {
    const user = userEvent.setup();
    vi.spyOn(oauthPopup, "openOAuthPopup").mockResolvedValueOnce({
      status: "success",
      code: "oauth-code-pending",
    });
    let resolveExchange!: (value: unknown) => void;
    vi.spyOn(api, "post").mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveExchange = resolve;
        }) as never,
    );

    renderGoogleAuthButton();
    const button = screen.getByTestId("google-auth-button");

    await user.click(button);

    await waitFor(() => {
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute("aria-busy", "true");
    });

    resolveExchange({
      data: {
        accessToken: "at-done",
        refreshToken: "rt-done",
        isNewUser: false,
      },
    });

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalled();
    });
  });

  it("exchanges code, logs in, toasts welcome, and redirects to returnTo for returning Google user (AC-37, AC-39, AC-47)", async () => {
    const user = userEvent.setup();
    const popupSpy = vi
      .spyOn(oauthPopup, "openOAuthPopup")
      .mockResolvedValueOnce({ status: "success", code: "oauth-code-1" });
    const postSpy = vi.spyOn(api, "post").mockResolvedValueOnce({
      data: {
        accessToken: "at-google-1",
        refreshToken: "rt-google-1",
        isNewUser: false,
      },
    } as never);

    renderGoogleAuthButton({ returnTo: "/checkout" });
    await user.click(screen.getByTestId("google-auth-button"));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        accessToken: "at-google-1",
        refreshToken: "rt-google-1",
      });
    });

    expect(popupSpy).toHaveBeenCalledWith("google");
    expect(postSpy).toHaveBeenCalledWith("/auth/oauth/exchange", {
      body: { code: "oauth-code-1" },
    });
    expect(toast.success).toHaveBeenCalledWith("Đăng nhập thành công!");
    expect(screen.getByTestId("location-probe")).toHaveTextContent("/checkout");
  });

  it("shows welcome onboarding toast when isNewUser is true (AC-38)", async () => {
    const user = userEvent.setup();
    vi.spyOn(oauthPopup, "openOAuthPopup").mockResolvedValueOnce({
      status: "success",
      code: "oauth-code-new",
    });
    vi.spyOn(api, "post").mockResolvedValueOnce({
      data: {
        accessToken: "at-google-new",
        refreshToken: "rt-google-new",
        isNewUser: true,
      },
    } as never);

    renderGoogleAuthButton({ returnTo: "/account" });
    await user.click(screen.getByTestId("google-auth-button"));

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "Chào mừng bạn gia nhập Ecom!",
      );
    });
    expect(screen.getByTestId("location-probe")).toHaveTextContent("/account");
  });

  it("sanitizes unsafe external returnTo to root '/' (AC-25, AC-47)", async () => {
    const user = userEvent.setup();
    vi.spyOn(oauthPopup, "openOAuthPopup").mockResolvedValueOnce({
      status: "success",
      code: "oauth-code-safe",
    });
    vi.spyOn(api, "post").mockResolvedValueOnce({
      data: {
        accessToken: "at-google-safe",
        refreshToken: "rt-google-safe",
        isNewUser: false,
      },
    } as never);

    renderGoogleAuthButton({ returnTo: "https://evil.example/phish" });
    await user.click(screen.getByTestId("google-auth-button"));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalled();
    });
    expect(screen.getByTestId("location-probe")).toHaveTextContent("/");
  });

  it("resets cleanly without error toast when user closes popup (AC-46)", async () => {
    const user = userEvent.setup();
    vi.spyOn(oauthPopup, "openOAuthPopup").mockResolvedValueOnce({
      status: "cancelled",
    });
    const postSpy = vi.spyOn(api, "post");

    renderGoogleAuthButton();
    const button = screen.getByTestId("google-auth-button");
    await user.click(button);

    await waitFor(() => {
      expect(button).not.toBeDisabled();
    });
    expect(postSpy).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("shows mapped error toast without calling exchange API when callback returns error (AC-41)", async () => {
    const user = userEvent.setup();
    vi.spyOn(oauthPopup, "openOAuthPopup").mockResolvedValueOnce({
      status: "error",
      error: "oauth_email_unverified",
    });
    const postSpy = vi.spyOn(api, "post");

    renderGoogleAuthButton();
    await user.click(screen.getByTestId("google-auth-button"));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        "Email của tài khoản này chưa được xác thực.",
      );
    });
    expect(postSpy).not.toHaveBeenCalled();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("shows blocked-popup guidance toast when window.open is blocked (AC-49)", async () => {
    const user = userEvent.setup();
    vi.spyOn(oauthPopup, "openOAuthPopup").mockRejectedValueOnce(
      new Error(oauthPopup.OAUTH_POPUP_BLOCKED_ERROR),
    );

    renderGoogleAuthButton();
    await user.click(screen.getByTestId("google-auth-button"));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        oauthPopup.POPUP_BLOCKED_MESSAGE,
      );
    });
  });

  it("recovers cleanly when /auth/oauth/exchange throws ApiError (AC-40)", async () => {
    const user = userEvent.setup();
    vi.spyOn(oauthPopup, "openOAuthPopup").mockResolvedValueOnce({
      status: "success",
      code: "expired-code",
    });
    vi.spyOn(api, "post").mockRejectedValueOnce(
      new ApiError({
        status: 401,
        code: "AUTH-014",
        message: "Invalid OAuth code",
      }),
    );

    renderGoogleAuthButton();
    const button = screen.getByTestId("google-auth-button");
    await user.click(button);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(button).not.toBeDisabled();
    });
    expect(mockLogin).not.toHaveBeenCalled();
  });
});
