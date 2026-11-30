import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";
import { toast } from "sonner";
import { api, ApiError } from "@ecom/api";
import { OAuthCallbackPage } from "./OAuthCallbackPage.tsx";
import {
  AuthContext,
  type AuthContextValue,
} from "@/features/auth/auth-context.ts";
import {
  clearOAuthPopupPending,
  markOAuthPopupPending,
  OAUTH_BROADCAST_CHANNEL,
  OAUTH_CALLBACK_EVENT_TYPE,
} from "@/utils/oauth-popup.ts";

vi.mock("sonner", () => ({
  toast: {
    info: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const postedBroadcasts: Array<{ channel: string; data: unknown }> = [];

class MockBroadcastChannel {
  readonly name: string;
  onmessage: ((event: MessageEvent) => void) | null = null;

  constructor(name: string) {
    this.name = name;
  }

  postMessage(data: unknown) {
    postedBroadcasts.push({ channel: this.name, data });
  }

  close() {}
}

function LocationProbe() {
  const location = useLocation();
  return (
    <div data-testid="location-probe">
      {location.pathname + location.search}
    </div>
  );
}

describe("OAuthCallbackPage (AC-41, AC-46, AC-48, AC-49)", () => {
  const originalOpener = Object.getOwnPropertyDescriptor(window, "opener");
  const originalClose = window.close;
  const originalBroadcastChannel = globalThis.BroadcastChannel;
  const mockLogin = vi.fn();

  function renderCallback(
    initialEntry: string,
    { strictMode = false }: { strictMode?: boolean } = {},
  ) {
    const authValue: AuthContextValue = {
      status: "guest",
      user: null,
      cartCount: 0,
      login: mockLogin,
      logout: vi.fn(),
    };

    const tree = (
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <OAuthCallbackPage />
          <LocationProbe />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    return render(strictMode ? <StrictMode>{tree}</StrictMode> : tree);
  }

  beforeEach(() => {
    vi.clearAllMocks();
    clearOAuthPopupPending();
    postedBroadcasts.length = 0;
    mockLogin.mockResolvedValue(undefined);
    globalThis.BroadcastChannel =
      MockBroadcastChannel as unknown as typeof BroadcastChannel;
    window.close = vi.fn();
  });

  afterEach(() => {
    clearOAuthPopupPending();
    vi.restoreAllMocks();
    window.close = originalClose;
    globalThis.BroadcastChannel = originalBroadcastChannel;
    if (originalOpener) {
      Object.defineProperty(window, "opener", originalOpener);
    } else {
      Reflect.deleteProperty(window, "opener");
    }
  });

  it("posts code to window.opener, broadcasts over BroadcastChannel, and closes popup (AC-48)", () => {
    const postMessage = vi.fn();
    Object.defineProperty(window, "opener", {
      configurable: true,
      value: { postMessage },
    });
    const postSpy = vi.spyOn(api, "post");

    renderCallback("/auth/callback?code=popup-code-1");

    expect(screen.getByText("Đang hoàn tất đăng nhập…")).toBeInTheDocument();
    expect(postMessage).toHaveBeenCalledWith(
      {
        type: OAUTH_CALLBACK_EVENT_TYPE,
        code: "popup-code-1",
        error: null,
      },
      window.location.origin,
    );
    expect(postedBroadcasts).toEqual([
      {
        channel: OAUTH_BROADCAST_CHANNEL,
        data: {
          type: OAUTH_CALLBACK_EVENT_TYPE,
          code: "popup-code-1",
          error: null,
        },
      },
    ]);
    expect(window.close).toHaveBeenCalledTimes(1);
    expect(postSpy).not.toHaveBeenCalled();
  });

  it("forwards callback error to opener and closes popup (AC-46, AC-48)", () => {
    const postMessage = vi.fn();
    Object.defineProperty(window, "opener", {
      configurable: true,
      value: { postMessage },
    });

    renderCallback("/auth/callback?error=oauth_denied");

    expect(postMessage).toHaveBeenCalledWith(
      {
        type: OAUTH_CALLBACK_EVENT_TYPE,
        code: null,
        error: "oauth_denied",
      },
      window.location.origin,
    );
    expect(window.close).toHaveBeenCalledTimes(1);
  });

  it("broadcasts via BroadcastChannel and closes even when COOP clears window.opener (AC-48)", () => {
    Object.defineProperty(window, "opener", {
      configurable: true,
      value: null,
    });
    markOAuthPopupPending();
    const postSpy = vi.spyOn(api, "post");

    renderCallback("/auth/callback?code=coop-code-99");

    expect(postedBroadcasts).toEqual([
      {
        channel: OAUTH_BROADCAST_CHANNEL,
        data: {
          type: OAUTH_CALLBACK_EVENT_TYPE,
          code: "coop-code-99",
          error: null,
        },
      },
    ]);
    expect(window.close).toHaveBeenCalledTimes(1);
    expect(postSpy).not.toHaveBeenCalled();
  });

  it("executes direct-tab exchange only once under React StrictMode and navigates home (AC-48)", async () => {
    Object.defineProperty(window, "opener", {
      configurable: true,
      value: null,
    });
    const postSpy = vi.spyOn(api, "post").mockResolvedValueOnce({
      data: {
        accessToken: "at-direct",
        refreshToken: "rt-direct",
        isNewUser: false,
      },
    } as never);

    renderCallback("/auth/callback?code=direct-code-1", { strictMode: true });

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        accessToken: "at-direct",
        refreshToken: "rt-direct",
      });
    });

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(postSpy).toHaveBeenCalledWith("/auth/oauth/exchange", {
      body: { code: "direct-code-1" },
    });
    expect(toast.success).toHaveBeenCalledWith("Đăng nhập thành công!");
    expect(screen.getByTestId("location-probe")).toHaveTextContent("/");
  });

  it("shows mapped error toast and redirects to /login when direct-tab receives ?error= (AC-41, AC-48)", async () => {
    Object.defineProperty(window, "opener", {
      configurable: true,
      value: null,
    });
    const postSpy = vi.spyOn(api, "post");

    renderCallback("/auth/callback?error=oauth_account_conflict");

    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent("/login");
    });
    expect(toast.error).toHaveBeenCalledWith(
      "Tài khoản này đã được liên kết với một tài khoản khác.",
    );
    expect(postSpy).not.toHaveBeenCalled();
  });

  it("redirects to /login with error toast when both code and error are missing in direct-tab (AC-48)", async () => {
    Object.defineProperty(window, "opener", {
      configurable: true,
      value: null,
    });

    renderCallback("/auth/callback");

    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent("/login");
    });
    expect(toast.error).toHaveBeenCalledWith(
      "Không thể xác thực tài khoản. Vui lòng thử lại.",
    );
  });

  it("redirects to /login when direct-tab exchange API fails (AC-40, AC-48)", async () => {
    Object.defineProperty(window, "opener", {
      configurable: true,
      value: null,
    });
    vi.spyOn(api, "post").mockRejectedValueOnce(
      new ApiError({
        status: 401,
        code: "AUTH-014",
        message: "Invalid OAuth exchange code",
      }),
    );

    renderCallback("/auth/callback?code=expired-code");

    await waitFor(() => {
      expect(screen.getByTestId("location-probe")).toHaveTextContent("/login");
    });
    expect(mockLogin).not.toHaveBeenCalled();
  });
});
