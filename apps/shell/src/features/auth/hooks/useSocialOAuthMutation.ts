import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/auth-context.ts";
import {
  authService,
  type AuthTokens,
  type OAuthExchangeResponseData,
  type SocialOAuthProvider,
} from "@/services/auth.service.ts";
import {
  mapOAuthErrorMessage,
  OAUTH_POPUP_BLOCKED_ERROR,
  openOAuthPopup,
  POPUP_BLOCKED_MESSAGE,
  type OAuthPopupResult,
} from "@/utils/oauth-popup.ts";

export type SocialOAuthOutcome =
  | { status: "success"; isNewUser: boolean }
  | { status: "cancelled" }
  | { status: "error" };

export async function completeOAuthCodeExchange(
  code: string,
  login: (tokens: AuthTokens) => Promise<void>,
): Promise<boolean> {
  const res = await authService.exchangeOAuthCode({ code });
  const data = res.data as unknown as OAuthExchangeResponseData;

  await login({
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
  });

  const isNewUser = Boolean(data.isNewUser);
  toast.success(
    isNewUser ? "Chào mừng bạn gia nhập Ecom!" : "Đăng nhập thành công!",
  );
  return isNewUser;
}

export function useSocialOAuthMutation(provider: SocialOAuthProvider) {
  const { login } = useAuth();

  const exchangeMutation = useMutation({
    mutationFn: async (code: string) => completeOAuthCodeExchange(code, login),
  });

  const startOAuth = async (): Promise<SocialOAuthOutcome> => {
    if (exchangeMutation.isPending) {
      return { status: "cancelled" };
    }

    let popupResult: OAuthPopupResult;
    try {
      popupResult = await openOAuthPopup(provider);
    } catch (err) {
      toast.error(
        err instanceof Error && err.message === OAUTH_POPUP_BLOCKED_ERROR
          ? POPUP_BLOCKED_MESSAGE
          : mapOAuthErrorMessage("oauth_unavailable"),
      );
      return { status: "error" };
    }

    if (popupResult.status === "cancelled") {
      return { status: "cancelled" };
    }

    if (popupResult.status === "error") {
      toast.error(mapOAuthErrorMessage(popupResult.error));
      return { status: "error" };
    }

    try {
      const isNewUser = await exchangeMutation.mutateAsync(popupResult.code);
      return {
        status: "success",
        isNewUser,
      };
    } catch {
      // Backend error is emitted centrally via api.onError (ToastHost)
      return { status: "error" };
    }
  };

  return {
    startOAuth,
    isPending: exchangeMutation.isPending,
  };
}
