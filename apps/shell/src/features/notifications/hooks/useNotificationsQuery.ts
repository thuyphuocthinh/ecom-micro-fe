import { useInfiniteQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys.ts";
import { notificationService } from "@/services/notification.service.ts";
import type { NotificationListFilters } from "../utils/notification-cache.ts";

export function useNotificationsQuery(
  filters: NotificationListFilters = {},
  options?: { enabled?: boolean },
) {
  const normalized = {
    ...(filters.category ? { category: filters.category } : {}),
    ...(filters.unreadOnly ? { unreadOnly: true } : {}),
  };

  return useInfiniteQuery({
    queryKey: queryKeys.notifications.list(normalized),
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const res = await notificationService.listNotifications({
        ...normalized,
        cursor: pageParam,
        limit: 15,
      });
      return { items: res.data ?? [], meta: res.meta };
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta?.hasMore && lastPage.meta?.nextCursor
        ? lastPage.meta.nextCursor
        : undefined,
    enabled: options?.enabled ?? true,
  });
}
