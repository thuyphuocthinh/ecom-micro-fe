import { useState, useCallback, useMemo, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { session } from "@ecom/api";
import { queryKeys } from "@/constants/queryKeys.ts";
import { currentUserQuery } from "@/features/profile/hooks/useCurrentUser.ts";
import { useLogoutMutation } from "./hooks/useLogoutMutation.ts";
import { useHasSession } from "./hooks/useHasSession.ts";
import { useAuthStatus } from "./hooks/useAuthStatus.ts";
import { useSessionSync } from "./hooks/useSessionSync.ts";
import { mergeGuestCart } from "./guest-cart-merge.ts";
import { syncGuestRecentlyViewed } from "./guest-recently-viewed-sync.ts";
import { AuthContext } from "./auth-context.ts";

/**
 * Who is signed in, for the whole shell. The login itself lives in `session` (`@ecom/api`), which
 * every app shares; this provider only follows it and offers `login` / `logout`.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const hasSession = useHasSession();
  const [loggingIn, setLoggingIn] = useState(false);
  const { status, user } = useAuthStatus(hasSession, loggingIn);
  useSessionSync(status);

  // `mutateAsync` keeps the same identity between renders (the mutation object does not)
  const { mutateAsync: logoutAsync } = useLogoutMutation();

  const login = useCallback(
    async (tokens: { accessToken: string; refreshToken: string }) => {
      // `checking` until the guest cart is in, so guest-only pages wait before leaving (AC-50)
      setLoggingIn(true);
      try {
        session.set(tokens);
        // Independent of each other: asked together. /users/me is the same query the header
        // reads, so it is sent once; a failure leaves it in error and the status at guest.
        await Promise.all([
          queryClient.fetchQuery(currentUserQuery()).catch(() => undefined),
          mergeGuestCart(),
          syncGuestRecentlyViewed(),
        ]);
        void queryClient.invalidateQueries({ queryKey: queryKeys.cart.all });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.catalog.recentlyViewed("user"),
        });
      } finally {
        setLoggingIn(false);
      }
    },
    [queryClient],
  );

  // Clearing the session is what the shell follows: nothing else to do here (AC-22)
  const logout = useCallback(async () => {
    await logoutAsync();
  }, [logoutAsync]);

  // One object until something it holds changes: components that read the auth context are not
  // re-rendered each time the provider renders for another reason (AC-6)
  const value = useMemo(
    () => ({ status, user, login, logout }),
    [status, user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
