import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { session } from "@ecom/api";
import { queryKeys } from "@/constants/queryKeys.ts";
import { clearUserData } from "@/utils/query-cache.ts";
import type { AuthStatus } from "@/types";
import { readHasSession } from "./useHasSession.ts";

const EXPIRED_MESSAGE = "Phiên đăng nhập đã hết hạn, hãy đăng nhập lại.";
const TOKEN_KEYS = new Set(["ecom.accessToken", "ecom.refreshToken"]);

/**
 * Keeps this tab in step with what happens to the login outside of it: the client giving up on the
 * tokens (AC-23) and another tab signing in or out (AC-27). The shown state follows by itself
 * (`useHasSession`); this hook only deals with the cached data and the message.
 */
export function useSessionSync(status: AuthStatus) {
  const queryClient = useQueryClient();

  // Only a person who was shown as signed in is told the session expired. A token that was already
  // dead when the page opened is a quiet return to guest (AC-19), not a message out of nowhere.
  const wasSignedIn = useRef(false);
  useEffect(() => {
    if (status === "signedIn") wasSignedIn.current = true;
  }, [status]);

  useEffect(() => {
    return session.onExpired(() => {
      const shouldTell = wasSignedIn.current;
      wasSignedIn.current = false;
      session.clear(); // the client already did; whoever else calls notifyExpired may not have
      clearUserData(queryClient);
      if (shouldTell) toast.info(EXPIRED_MESSAGE);
    });
  }, [queryClient]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      const whole = event.key === null; // the whole storage was cleared
      if (!whole && !TOKEN_KEYS.has(event.key!)) return;
      // Another tab renewing its access token writes a token over a token: nothing to do
      if (!whole && (event.oldValue === null) === (event.newValue === null))
        return;

      if (readHasSession()) {
        // `useCurrentUser` asks /users/me again by itself; the cart belongs to the new login
        void queryClient.invalidateQueries({ queryKey: queryKeys.cart.all });
      } else {
        clearUserData(queryClient);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [queryClient]);
}
