import { useSyncExternalStore } from "react";
import { session } from "@ecom/api";

/** Whether the shared session holds a login (an access or a refresh token). */
export function readHasSession(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(session.getAccessToken() || session.getRefreshToken());
}

/**
 * The one answer in the shell to "is there a login": it follows `session.set` / `session.clear`
 * wherever they happen (login, logout, the client giving up on a token) and other tabs. A renewed
 * access token does not re-render anything, since the answer stays `true`.
 */
export function useHasSession(): boolean {
  return useSyncExternalStore(session.subscribe, readHasSession, () => false);
}
