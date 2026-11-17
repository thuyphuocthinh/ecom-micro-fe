import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { toast } from "sonner";
import { api } from "@ecom/api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FacebookAuthButton } from "./FacebookAuthButton.tsx";
import { AuthContext, type AuthContextValue } from "./auth-context.ts";
import * as fbAuthUtil from "@/utils/facebook-auth.ts";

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

describe("FacebookAuthButton (AC-42 -> AC-47)", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default mock window.FB
    (window as unknown as { FB: unknown }).FB = {
      init: vi.fn(),
      login: vi.fn((cb: (res: fbAuthUtil.FacebookAuthResponse) => void) => {
        cb({
          status: "connected",
          authResponse: {
            accessToken: "mock-fb-token-123",
            expiresIn: 3600,
            signedRequest: "mock-sr",
            userID: "fb-user-1",
          },
        });
      }),
      getLoginStatus: vi.fn(),
    };
  });

  afterEach(() => {
    delete (window as unknown as { FB?: unknown }).FB;
  });

  it("returns null when VITE_FACEBOOK_APP_ID is missing and window.FB is not present (AC-47)", () => {
    delete (window as unknown as { FB?: unknown }).FB;
    vi.spyOn(fbAuthUtil, "getFacebookAppId").mockReturnValue("");

    renderFacebookAuthButton();

    expect(screen.queryByTestId("facebook-auth-button")).toBeNull();
  });

  it("renders Facebook button with correct label for context='signin' and 'signup' (AC-42)", async () => {
    vi.spyOn(fbAuthUtil, "getFacebookAppId").mockReturnValue("123456");

    const { unmount } = renderFacebookAuthButton({ context: "signin" });
    await waitFor(() => {
      expect(screen.getByTestId("facebook-auth-button")).toHaveTextContent(
        "Tiếp tục với Facebook",
      );
    });
    unmount();

    renderFacebookAuthButton({ context: "signup" });
    await waitFor(() => {
      expect(screen.getByTestId("facebook-auth-button")).toHaveTextContent(
        "Đăng ký với Facebook",
      );
    });
  });

  it("logs in successfully and navigates to returnTo when existing user (AC-43, AC-45)", async () => {
    const user = userEvent.setup();
    vi.spyOn(fbAuthUtil, "getFacebookAppId").mockReturnValue("123456");

    vi.spyOn(api, "post").mockResolvedValueOnce({
      data: {
        accessToken: "app-access-token",
        refreshToken: "app-refresh-token",
        isNewUser: false,
      },
    } as any);

    renderFacebookAuthButton({ returnTo: "/checkout" });

    const button = await screen.findByTestId("facebook-auth-button");
    await user.click(button);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        accessToken: "app-access-token",
        refreshToken: "app-refresh-token",
      });
      expect(toast.success).toHaveBeenCalledWith("Đăng nhập thành công!");
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/checkout",
      );
    });
  });

  it("shows welcome toast when registering as a new user (AC-44)", async () => {
    const user = userEvent.setup();
    vi.spyOn(fbAuthUtil, "getFacebookAppId").mockReturnValue("123456");

    vi.spyOn(api, "post").mockResolvedValueOnce({
      data: {
        accessToken: "app-access-token",
        refreshToken: "app-refresh-token",
        isNewUser: true,
      },
    } as any);

    renderFacebookAuthButton({ returnTo: "/account" });

    const button = await screen.findByTestId("facebook-auth-button");
    await user.click(button);

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith(
        "Chào mừng bạn gia nhập Ecom!",
      );
      expect(screen.getByTestId("location-probe")).toHaveTextContent(
        "/account",
      );
    });
  });

  it("resets gracefully without error toast when user cancels Facebook popup (AC-46)", async () => {
    const user = userEvent.setup();
    vi.spyOn(fbAuthUtil, "getFacebookAppId").mockReturnValue("123456");

    // Simulate user closing popup
    (window as unknown as { FB: any }).FB.login = vi.fn((cb: any) => {
      cb({ status: "not_authorized", authResponse: null });
    });

    renderFacebookAuthButton();

    const button = await screen.findByTestId("facebook-auth-button");
    await user.click(button);

    await waitFor(() => {
      expect(mockLogin).not.toHaveBeenCalled();
      expect(toast.error).not.toHaveBeenCalled();
      expect(button).not.toBeDisabled();
    });
  });
});
