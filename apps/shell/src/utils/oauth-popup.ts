import { getOrCreateDeviceId } from "@ecom/api";
import type { OAuthCallbackMessage, SocialOAuthProvider } from "@/types";

export const OAUTH_CALLBACK_EVENT_TYPE = "ecom:oauth-callback" as const;
export const OAUTH_BROADCAST_CHANNEL = "ecom:oauth" as const;
export const OAUTH_PENDING_STORAGE_KEY = "ecom:oauth:pending" as const;
export const OAUTH_POPUP_BLOCKED_ERROR = "OAUTH_POPUP_BLOCKED" as const;
export const POPUP_BLOCKED_MESSAGE =
  "Trình duyệt đang chặn cửa sổ đăng nhập (popup). Vui lòng cho phép popup và thử lại.";

const POPUP_WIDTH = 520;
const POPUP_HEIGHT = 640;
const OAUTH_TIMEOUT_MS = 5 * 60 * 1000;

export type OAuthPopupResult =
  | { status: "success"; code: string }
  | { status: "error"; error: string }
  | { status: "cancelled" };

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_denied: "Bạn đã hủy đăng nhập.",
  oauth_invalid_state:
    "Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.",
  oauth_invalid_token: "Không thể xác thực tài khoản. Vui lòng thử lại.",
  oauth_email_unverified: "Email của tài khoản này chưa được xác thực.",
  oauth_account_conflict:
    "Tài khoản này đã được liên kết với một tài khoản khác.",
  oauth_account_suspended: "Tài khoản của bạn đã bị tạm khóa.",
  oauth_unavailable:
    "Dịch vụ đăng nhập tạm thời gián đoạn. Vui lòng thử lại sau.",
};

const DEFAULT_OAUTH_ERROR_MESSAGE = "Đăng nhập thất bại. Vui lòng thử lại.";

let cancelActivePopupWait: (() => void) | null = null;

function getApiBaseUrl(): string {
  const raw = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
  if (!raw) {
    return "/api/v1";
  }
  const normalized = raw.replace(/\/+$/, "");
  return normalized.endsWith("/api/v1") ? normalized : `${normalized}/api/v1`;
}

export function getOAuthStartUrl(provider: SocialOAuthProvider): string {
  const base = `${getApiBaseUrl()}/auth/oauth/${encodeURIComponent(provider)}`;
  const deviceId = getOrCreateDeviceId();
  return deviceId ? `${base}?deviceId=${encodeURIComponent(deviceId)}` : base;
}

export function mapOAuthErrorMessage(code: string): string {
  return OAUTH_ERROR_MESSAGES[code] ?? DEFAULT_OAUTH_ERROR_MESSAGE;
}

export function markOAuthPopupPending(): void {
  try {
    window.localStorage.setItem(OAUTH_PENDING_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage access restrictions
  }
}

export function clearOAuthPopupPending(): void {
  try {
    window.localStorage.removeItem(OAUTH_PENDING_STORAGE_KEY);
  } catch {
    // Ignore storage access restrictions
  }
}

export function hasPendingOAuthPopup(): boolean {
  try {
    const raw = window.localStorage.getItem(OAUTH_PENDING_STORAGE_KEY);
    if (!raw) return false;
    const startedAt = Number(raw);
    return (
      Number.isFinite(startedAt) && Date.now() - startedAt < OAUTH_TIMEOUT_MS
    );
  } catch {
    return false;
  }
}

function parseOAuthCallbackMessage(data: unknown): OAuthCallbackMessage | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const raw = data as Partial<OAuthCallbackMessage>;
  if (raw.type !== OAUTH_CALLBACK_EVENT_TYPE) {
    return null;
  }
  return {
    type: OAUTH_CALLBACK_EVENT_TYPE,
    code: typeof raw.code === "string" && raw.code ? raw.code : null,
    error: typeof raw.error === "string" && raw.error ? raw.error : null,
  };
}

function toPopupResult(payload: OAuthCallbackMessage): OAuthPopupResult {
  if (payload.error) {
    return { status: "error", error: payload.error };
  }
  if (payload.code) {
    return { status: "success", code: payload.code };
  }
  return { status: "error", error: "oauth_invalid_token" };
}

function buildPopupFeatures(): string {
  const outerWidth = window.outerWidth > 0 ? window.outerWidth : 1024;
  const outerHeight = window.outerHeight > 0 ? window.outerHeight : 768;
  const screenX = window.screenX ?? 0;
  const screenY = window.screenY ?? 0;
  const left = Math.max(
    0,
    Math.round(screenX + (outerWidth - POPUP_WIDTH) / 2),
  );
  const top = Math.max(
    0,
    Math.round(screenY + (outerHeight - POPUP_HEIGHT) / 2),
  );

  return `width=${POPUP_WIDTH},height=${POPUP_HEIGHT},left=${left},top=${top},popup=yes,resizable=yes,scrollbars=yes`;
}

export function openOAuthPopup(
  provider: SocialOAuthProvider,
): Promise<OAuthPopupResult> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("window is not available"));
  }

  cancelActivePopupWait?.();

  const popup = window.open(
    getOAuthStartUrl(provider),
    "ecom_oauth_popup",
    buildPopupFeatures(),
  );

  if (!popup) {
    clearOAuthPopupPending();
    return Promise.reject(new Error(OAUTH_POPUP_BLOCKED_ERROR));
  }

  markOAuthPopupPending();

  try {
    popup.focus?.();
  } catch {
    // Ignore cross-origin focus restrictions
  }

  return new Promise<OAuthPopupResult>((resolve) => {
    let settled = false;
    let timeoutTimer: number | null = null;
    let channel: BroadcastChannel | null = null;

    const cleanup = () => {
      window.removeEventListener("message", handleMessage);
      if (timeoutTimer !== null) {
        window.clearTimeout(timeoutTimer);
        timeoutTimer = null;
      }
      if (channel) {
        try {
          channel.close();
        } catch {
          // Ignore close errors
        }
        channel = null;
      }
    };

    const finish = (result: OAuthPopupResult, clearPending = true) => {
      if (settled) return;
      settled = true;
      if (cancelActivePopupWait === cancelCurrent) {
        cancelActivePopupWait = null;
      }
      if (clearPending) {
        clearOAuthPopupPending();
      }
      cleanup();
      resolve(result);
    };

    const cancelCurrent = () => {
      finish({ status: "cancelled" }, false);
    };
    cancelActivePopupWait = cancelCurrent;

    const handlePayload = (data: unknown) => {
      const parsed = parseOAuthCallbackMessage(data);
      if (!parsed) return;
      finish(toPopupResult(parsed));
    };

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) {
        return;
      }
      handlePayload(event.data);
    };

    window.addEventListener("message", handleMessage);

    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel(OAUTH_BROADCAST_CHANNEL);
        channel.onmessage = (event: MessageEvent) => {
          handlePayload(event.data);
        };
      } catch {
        channel = null;
      }
    }

    timeoutTimer = window.setTimeout(() => {
      finish({ status: "error", error: "oauth_invalid_state" });
    }, OAUTH_TIMEOUT_MS);
  });
}
