import { useCurrentUser } from "@/features/profile/hooks/useCurrentUser.ts";
import type { AuthStatus, UserProfile } from "@/types";

export interface AuthStatusInput {
  hasSession: boolean;
  /** `login()` is still running (the user and the guest cart are on their way) */
  loggingIn: boolean;
  /** `GET /users/me` has neither answered nor failed yet */
  userPending: boolean;
  user: UserProfile | null;
}

/**
 * What the header and the guards show. While a login runs it stays `checking`, so guest-only pages
 * do not leave before the guest cart is merged (AC-50). A session whose `/users/me` failed reads as
 * a guest (AC-19).
 */
export function deriveAuthStatus({
  hasSession,
  loggingIn,
  userPending,
  user,
}: AuthStatusInput): AuthStatus {
  if (!hasSession) return "guest";
  if (loggingIn) return "checking";
  if (user) return "signedIn";
  return userPending ? "checking" : "guest";
}

export function useAuthStatus(hasSession: boolean, loggingIn: boolean) {
  const userQuery = useCurrentUser();
  const user = hasSession ? (userQuery.data ?? null) : null;
  const status = deriveAuthStatus({
    hasSession,
    loggingIn,
    userPending: userQuery.isPending,
    user,
  });
  return { status, user };
}
