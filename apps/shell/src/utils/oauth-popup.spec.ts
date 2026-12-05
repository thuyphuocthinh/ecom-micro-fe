import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEVICE_ID_STORAGE_KEY, resetMemoryDeviceId } from "@ecom/api";
import {
  clearOAuthPopupPending,
  getOAuthStartUrl,
  hasPendingOAuthPopup,
  mapOAuthErrorMessage,
  markOAuthPopupPending,
  OAUTH_BROADCAST_CHANNEL,
  OAUTH_CALLBACK_EVENT_TYPE,
  OAUTH_POPUP_BLOCKED_ERROR,
  openOAuthPopup,
} from "./oauth-popup.ts";

class MockBroadcastChannel {
  private static registry = new Map<string, Set<MockBroadcastChannel>>();
  readonly name: string;
  onmessage: ((event: MessageEvent) => void) | null = null;

  constructor(name: string) {
    this.name = name;
    const peers = MockBroadcastChannel.registry.get(name) ?? new Set();
    peers.add(this);
    MockBroadcastChannel.registry.set(name, peers);
  }

  postMessage(data: unknown) {
    const peers = MockBroadcastChannel.registry.get(this.name);
    if (!peers) return;
    for (const peer of peers) {
      if (peer !== this) {
        peer.onmessage?.({ data } as MessageEvent);
      }
    }
  }

  close() {
    MockBroadcastChannel.registry.get(this.name)?.delete(this);
  }

  static reset() {
    MockBroadcastChannel.registry.clear();
  }
}

describe("oauth-popup utility", () => {
  const originalBroadcastChannel = globalThis.BroadcastChannel;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.unstubAllEnvs();
    window.localStorage.clear();
    resetMemoryDeviceId();
    MockBroadcastChannel.reset();
    globalThis.BroadcastChannel =
      MockBroadcastChannel as unknown as typeof BroadcastChannel;
  });

  afterEach(() => {
    clearOAuthPopupPending();
    window.localStorage.clear();
    document.cookie = `${DEVICE_ID_STORAGE_KEY}=; path=/; max-age=0`;
    resetMemoryDeviceId();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    MockBroadcastChannel.reset();
    globalThis.BroadcastChannel = originalBroadcastChannel;
  });

  describe("getOAuthStartUrl", () => {
    it("falls back to relative /api/v1 and attaches persisted deviceId query when VITE_API_URL is empty", () => {
      vi.stubEnv("VITE_API_URL", "");
      window.localStorage.setItem(
        DEVICE_ID_STORAGE_KEY,
        "550e8400-e29b-41d4-a716-446655440000",
      );
      expect(getOAuthStartUrl("google")).toBe(
        "/api/v1/auth/oauth/google?deviceId=550e8400-e29b-41d4-a716-446655440000",
      );
      expect(getOAuthStartUrl("facebook")).toBe(
        "/api/v1/auth/oauth/facebook?deviceId=550e8400-e29b-41d4-a716-446655440000",
      );
    });

    it("normalizes VITE_API_URL with trailing slash or existing /api/v1 and preserves deviceId", () => {
      window.localStorage.setItem(
        DEVICE_ID_STORAGE_KEY,
        "550e8400-e29b-41d4-a716-446655440000",
      );
      vi.stubEnv("VITE_API_URL", "http://localhost:4000/");
      expect(getOAuthStartUrl("google")).toBe(
        "http://localhost:4000/api/v1/auth/oauth/google?deviceId=550e8400-e29b-41d4-a716-446655440000",
      );

      vi.stubEnv("VITE_API_URL", "https://api.ecom.vn/api/v1");
      expect(getOAuthStartUrl("facebook")).toBe(
        "https://api.ecom.vn/api/v1/auth/oauth/facebook?deviceId=550e8400-e29b-41d4-a716-446655440000",
      );
    });
  });

  describe("mapOAuthErrorMessage (AC-41, AC-46)", () => {
    it.each([
      ["oauth_denied", "Bạn đã hủy đăng nhập."],
      [
        "oauth_invalid_state",
        "Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.",
      ],
      [
        "oauth_invalid_token",
        "Không thể xác thực tài khoản. Vui lòng thử lại.",
      ],
      ["oauth_email_unverified", "Email của tài khoản này chưa được xác thực."],
      [
        "oauth_account_conflict",
        "Tài khoản này đã được liên kết với một tài khoản khác.",
      ],
      ["oauth_account_suspended", "Tài khoản của bạn đã bị tạm khóa."],
      [
        "oauth_unavailable",
        "Dịch vụ đăng nhập tạm thời gián đoạn. Vui lòng thử lại sau.",
      ],
      ["unknown_error_code", "Đăng nhập thất bại. Vui lòng thử lại."],
    ])("maps %s cleanly", (code, expected) => {
      expect(mapOAuthErrorMessage(code)).toBe(expected);
    });
  });

  describe("pending storage flag", () => {
    it("tracks pending popup state and expires after timeout", () => {
      expect(hasPendingOAuthPopup()).toBe(false);
      markOAuthPopupPending();
      expect(hasPendingOAuthPopup()).toBe(true);

      vi.advanceTimersByTime(5 * 60 * 1000 + 1);
      expect(hasPendingOAuthPopup()).toBe(false);
    });
  });

  describe("openOAuthPopup (AC-44, AC-46, AC-48, AC-49)", () => {
    it("rejects with OAUTH_POPUP_BLOCKED when window.open returns null (AC-49)", async () => {
      vi.stubEnv("VITE_API_URL", "");
      window.localStorage.setItem(
        DEVICE_ID_STORAGE_KEY,
        "550e8400-e29b-41d4-a716-446655440000",
      );
      const openSpy = vi.spyOn(window, "open").mockReturnValue(null);

      await expect(openOAuthPopup("google")).rejects.toThrow(
        OAUTH_POPUP_BLOCKED_ERROR,
      );
      expect(openSpy).toHaveBeenCalledWith(
        "/api/v1/auth/oauth/google?deviceId=550e8400-e29b-41d4-a716-446655440000",
        "ecom_oauth_popup",
        expect.stringContaining("width=520,height=640"),
      );
      expect(hasPendingOAuthPopup()).toBe(false);
    });

    it("resolves code from same-origin postMessage without touching popup.closed (COOP-safe, AC-49)", async () => {
      const closedGetter = vi.fn(() => false);
      const mockPopup = { focus: vi.fn() } as unknown as Window;
      Object.defineProperty(mockPopup, "closed", { get: closedGetter });
      vi.spyOn(window, "open").mockReturnValue(mockPopup);
      const removeSpy = vi.spyOn(window, "removeEventListener");

      const promise = openOAuthPopup("google");
      expect(hasPendingOAuthPopup()).toBe(true);

      await vi.advanceTimersByTimeAsync(1000);
      expect(closedGetter).not.toHaveBeenCalled();

      // Cross-origin payload must be ignored
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: "https://evil.example",
          data: {
            type: OAUTH_CALLBACK_EVENT_TYPE,
            code: "stolen",
            error: null,
          },
        }),
      );

      // Wrong message type must be ignored
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: window.location.origin,
          data: { type: "other:event", code: "ignored", error: null },
        }),
      );

      // Valid same-origin callback payload
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: window.location.origin,
          data: {
            type: OAUTH_CALLBACK_EVENT_TYPE,
            code: "valid-code-123",
            error: null,
          },
        }),
      );

      await expect(promise).resolves.toEqual({
        status: "success",
        code: "valid-code-123",
      });
      expect(hasPendingOAuthPopup()).toBe(false);
      expect(removeSpy).toHaveBeenCalledWith("message", expect.any(Function));
    });

    it("receives error result via BroadcastChannel fallback (AC-48)", async () => {
      const mockPopup = { focus: vi.fn() } as unknown as Window;
      vi.spyOn(window, "open").mockReturnValue(mockPopup);

      const promise = openOAuthPopup("facebook");
      const sender = new MockBroadcastChannel(OAUTH_BROADCAST_CHANNEL);
      sender.postMessage({
        type: OAUTH_CALLBACK_EVENT_TYPE,
        code: null,
        error: "oauth_account_conflict",
      });
      sender.close();

      await expect(promise).resolves.toEqual({
        status: "error",
        error: "oauth_account_conflict",
      });
    });

    it("cancels earlier wait cleanly when user re-opens popup (AC-46)", async () => {
      const mockPopup = { focus: vi.fn() } as unknown as Window;
      vi.spyOn(window, "open").mockReturnValue(mockPopup);

      const firstPromise = openOAuthPopup("google");
      const secondPromise = openOAuthPopup("facebook");

      await expect(firstPromise).resolves.toEqual({ status: "cancelled" });
      expect(hasPendingOAuthPopup()).toBe(true);

      window.dispatchEvent(
        new MessageEvent("message", {
          origin: window.location.origin,
          data: {
            type: OAUTH_CALLBACK_EVENT_TYPE,
            code: "second-code",
            error: null,
          },
        }),
      );

      await expect(secondPromise).resolves.toEqual({
        status: "success",
        code: "second-code",
      });
      expect(hasPendingOAuthPopup()).toBe(false);
    });
  });
});
