import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { PageMeta } from "@ecom/api";
import { queryKeys } from "@/constants/queryKeys.ts";
import type {
  NotificationCategory,
  NotificationItem,
  NotificationListParams,
} from "@/types";

export interface NotificationListPage {
  items: NotificationItem[];
  meta?: PageMeta;
}

export type NotificationsInfiniteData = InfiniteData<
  NotificationListPage,
  string | undefined
>;

export type NotificationListFilters = Pick<
  NotificationListParams,
  "category" | "unreadOnly"
>;

function matchesFilters(
  notification: NotificationItem,
  filters: NotificationListFilters,
): boolean {
  if (filters.category && notification.category !== filters.category) {
    return false;
  }
  if (filters.unreadOnly && notification.readAt !== null) {
    return false;
  }
  return true;
}

export function prependNotificationToCache(
  queryClient: QueryClient,
  notification: NotificationItem,
): boolean {
  const queries = queryClient.getQueriesData<NotificationsInfiniteData>({
    queryKey: queryKeys.notifications.lists(),
  });

  const alreadyCached = queries.some(([, data]) =>
    data?.pages.some((p) => p.items.some((i) => i.id === notification.id)),
  );

  for (const [queryKey, data] of queries) {
    if (!data || data.pages.length === 0) continue;
    const filters = (queryKey[2] ?? {}) as NotificationListFilters;
    const shouldPrepend =
      matchesFilters(notification, filters) &&
      !data.pages.some((p) => p.items.some((i) => i.id === notification.id));

    if (!shouldPrepend && (notification.readAt !== null || alreadyCached)) {
      continue;
    }

    queryClient.setQueryData<NotificationsInfiniteData>(queryKey, {
      ...data,
      pages: data.pages.map((page, idx) => ({
        ...page,
        items:
          shouldPrepend && idx === 0
            ? [notification, ...page.items]
            : page.items,
      })),
    });
  }

  if (notification.readAt === null && !alreadyCached) {
    queryClient.setQueryData<number>(
      queryKeys.notifications.unreadCount(),
      (prev = 0) => prev + 1,
    );
  }

  return !alreadyCached;
}

export function applyNotificationReadToCache(
  queryClient: QueryClient,
  params: { notificationId: string; readAt: string; unreadCount: number },
): void {
  queryClient.setQueriesData<NotificationsInfiniteData>(
    { queryKey: queryKeys.notifications.lists() },
    (prev) =>
      prev && {
        ...prev,
        pages: prev.pages.map((page) => ({
          ...page,
          items: page.items.map((item) =>
            item.id === params.notificationId && item.readAt === null
              ? { ...item, readAt: params.readAt }
              : item,
          ),
        })),
      },
  );
  queryClient.setQueryData<number>(
    queryKeys.notifications.unreadCount(),
    params.unreadCount,
  );
}

export function applyNotificationReadAllToCache(
  queryClient: QueryClient,
  params: {
    category?: NotificationCategory | null;
    readAt: string;
    unreadCount: number;
  },
): void {
  const targetCategory = params.category ?? null;
  queryClient.setQueriesData<NotificationsInfiniteData>(
    { queryKey: queryKeys.notifications.lists() },
    (prev) =>
      prev && {
        ...prev,
        pages: prev.pages.map((page) => ({
          ...page,
          items: page.items.map((item) =>
            (targetCategory === null || item.category === targetCategory) &&
            item.readAt === null
              ? { ...item, readAt: params.readAt }
              : item,
          ),
        })),
      },
  );
  queryClient.setQueryData<number>(
    queryKeys.notifications.unreadCount(),
    params.unreadCount,
  );
}

const DOMAIN_INVALIDATORS: Record<
  string,
  (queryClient: QueryClient, notification: NotificationItem) => void
> = {
  ORDER: (qc) => void qc.invalidateQueries({ queryKey: queryKeys.orders.all }),
  SUPPORT: (qc, n) => {
    void qc.invalidateQueries({ queryKey: queryKeys.support.lists() });
    if (n.targetId) {
      void qc.invalidateQueries({
        queryKey: queryKeys.support.detail(n.targetId),
      });
    }
  },
  VOUCHER: (qc) =>
    void qc.invalidateQueries({ queryKey: queryKeys.cart.vouchers() }),
};

export function invalidateNotificationDomain(
  queryClient: QueryClient,
  notification: NotificationItem,
): void {
  DOMAIN_INVALIDATORS[notification.category]?.(queryClient, notification);
}
