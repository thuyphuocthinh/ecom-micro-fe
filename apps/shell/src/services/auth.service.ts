import { api } from "@ecom/api";
import type {
  LoginPayload,
  RegisterPayload,
  VerifyEmailPayload,
  ResendVerificationPayload,
  ForgotPasswordPayload,
  ResetPasswordPayload,
  OAuthExchangePayload,
} from "@/types";

export type {
  LoginPayload,
  RegisterPayload,
  VerifyEmailPayload,
  ResendVerificationPayload,
  AuthTokens,
  RegisterResponseData,
  ResendVerificationResponseData,
  ForgotPasswordPayload,
  ForgotPasswordResponseData,
  ResetPasswordPayload,
  PendingPasswordResetSession,
  SocialOAuthProvider,
  OAuthExchangePayload,
  OAuthExchangeResponseData,
  OAuthCallbackMessage,
} from "@/types";

export const authService = {
  login(payload: LoginPayload) {
    return api.post("/auth/login", {
      body: {
        email: payload.email,
        password: payload.password,
      },
      ...(payload.turnstileToken
        ? { turnstileToken: payload.turnstileToken }
        : {}),
    });
  },

  register(payload: RegisterPayload) {
    return api.post("/auth/register", {
      body: {
        displayName: payload.displayName,
        email: payload.email,
        password: payload.password,
      },
      ...(payload.turnstileToken
        ? { turnstileToken: payload.turnstileToken }
        : {}),
    });
  },

  verifyEmail(payload: VerifyEmailPayload) {
    return api.post("/auth/verify-email", {
      body: {
        email: payload.email,
        code: payload.code,
        password: payload.password,
      },
    });
  },

  resendVerification(payload: ResendVerificationPayload) {
    return api.post("/auth/resend-verification", {
      body: {
        email: payload.email,
      },
    });
  },

  forgotPassword(payload: ForgotPasswordPayload) {
    return api.post("/auth/forgot-password", {
      body: {
        email: payload.email,
      },
      ...(payload.turnstileToken
        ? { turnstileToken: payload.turnstileToken }
        : {}),
    });
  },

  resetPassword(payload: ResetPasswordPayload) {
    return api.post("/auth/reset-password", {
      body: {
        email: payload.email,
        code: payload.code,
        newPassword: payload.newPassword,
      },
    });
  },

  exchangeOAuthCode(payload: OAuthExchangePayload) {
    return api.post("/auth/oauth/exchange", {
      body: {
        code: payload.code,
      },
    });
  },

  changePassword(payload: { currentPassword: string; newPassword: string }) {
    return api.post("/auth/change-password", {
      body: {
        currentPassword: payload.currentPassword,
        newPassword: payload.newPassword,
      },
    });
  },

  logout() {
    return api.post("/auth/logout", { silent: true });
  },

  listSessions() {
    return api.get("/auth/sessions");
  },

  revokeSession(id: string) {
    return api.delete("/auth/sessions/{id}", {
      params: { id },
    });
  },

  revokeOtherSessions() {
    return api.post("/auth/sessions/revoke-others");
  },
};
