import { queryOptions, useQuery } from "@tanstack/react-query";
import { ApiError, session } from "@ecom/api";
import { queryKeys } from "@/constants/queryKeys.ts";
import { userService } from "@/services/user.service.ts";
import { useHasSession } from "@/features/auth/hooks/useHasSession.ts";
import type { UserProfile } from "@/types";

/** The account can no longer be used with this login: the tokens are worth nothing (AC-19). */
const DEAD_LOGIN_STATUSES = new Set([401, 403, 404]);

/**
 * `GET /users/me` as one query, shared by `useCurrentUser` and `login()`: when both ask at the
 * same moment, TanStack Query sends ONE request.
 */
export const currentUserQuery = () =>
  queryOptions({
    queryKey: queryKeys.user.me(),
    queryFn: async (): Promise<UserProfile> => {
      try {
        const res = await userService.getMe({ silent: true });
        return res.data as unknown as UserProfile;
      } catch (err) {
        // Only an answer about the account ends the login; a lost network or a 5xx does not
        if (err instanceof ApiError && DEAD_LOGIN_STATUSES.has(err.status)) {
          session.clear();
        }
        throw err;
      }
    },
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

export function useCurrentUser() {
  const hasSession = useHasSession();
  return useQuery({ ...currentUserQuery(), enabled: hasSession });
}
