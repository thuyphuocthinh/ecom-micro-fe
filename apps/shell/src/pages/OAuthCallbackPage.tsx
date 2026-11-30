import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { Spinner } from "@ecom/ui";
import { useAuth } from "@/features/auth/auth-context.ts";
import { completeOAuthCodeExchange } from "@/features/auth/hooks/useSocialOAuthMutation.ts";
import type { OAuthCallbackMessage } from "@/services/auth.service.ts";
import {
  clearOAuthPopupPending,
  hasPendingOAuthPopup,
  mapOAuthErrorMessage,
  OAUTH_BROADCAST_CHANNEL,
  OAUTH_CALLBACK_EVENT_TYPE,
} from "@/utils/oauth-popup.ts";

export function OAuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const code = searchParams.get("code");
    const error = searchParams.get("error");
    const hasOpener = Boolean(window.opener && window.opener !== window);

    if (hasOpener || hasPendingOAuthPopup()) {
      clearOAuthPopupPending();

      const payload: OAuthCallbackMessage = {
        type: OAUTH_CALLBACK_EVENT_TYPE,
        code,
        error,
      };

      if (hasOpener) {
        try {
          window.opener.postMessage(payload, window.location.origin);
        } catch {
          // Fallback to BroadcastChannel if opener communication throws
        }
      }

      if (typeof BroadcastChannel !== "undefined") {
        try {
          const channel = new BroadcastChannel(OAUTH_BROADCAST_CHANNEL);
          channel.postMessage(payload);
          channel.close();
        } catch {
          // Ignore BroadcastChannel unavailability
        }
      }

      window.close();
      return;
    }

    if (error) {
      toast.error(mapOAuthErrorMessage(error));
      navigate("/login", { replace: true });
      return;
    }

    if (!code) {
      toast.error(mapOAuthErrorMessage("oauth_invalid_token"));
      navigate("/login", { replace: true });
      return;
    }

    void (async () => {
      try {
        await completeOAuthCodeExchange(code, login);
        navigate("/", { replace: true });
      } catch {
        // Error toast is already emitted via api.onError (ToastHost)
        navigate("/login", { replace: true });
      }
    })();
  }, [login, navigate, searchParams]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen flex flex-col items-center justify-center gap-3 px-4 bg-canvas text-ink"
    >
      <Spinner />
      <p className="text-sm text-ink-2">Đang hoàn tất đăng nhập…</p>
    </div>
  );
}
