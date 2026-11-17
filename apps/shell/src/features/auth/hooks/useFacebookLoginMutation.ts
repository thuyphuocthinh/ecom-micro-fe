import { useMutation } from "@tanstack/react-query";
import { authService } from "@/services/auth.service.ts";
import { useAuth } from "@/features/auth/auth-context.ts";
import type { FacebookLoginPayload, FacebookLoginResponseData } from "@/types";

export function useFacebookLoginMutation() {
  const { login } = useAuth();

  return useMutation({
    mutationFn: async (payload: FacebookLoginPayload) => {
      const res = await authService.loginWithFacebook(payload);
      const data = res.data as unknown as FacebookLoginResponseData;
      await login({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });
      return data;
    },
  });
}
