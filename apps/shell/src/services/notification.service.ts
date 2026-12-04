import { api, type ApiResult } from "@ecom/api";
import type {
  MarkAllNotificationsReadResponse,
  MarkNotificationReadResponse,
  NotificationCategory,
  NotificationItem,
  NotificationListParams,
  NotificationUnreadCountResponse,
} from "@/types";

const NOTIFICATION_ROUTES = {
  LIST: "/notifications",
  UNREAD_COUNT: "/notifications/unread-count",
  MARK_READ: "/notifications/{id}/read",
  READ_ALL: "/notifications/read-all",
} as const;

const DEFAULT_PAGE_LIMIT = 15;

export const notificationService = {
  listNotifications(
    params?: NotificationListParams,
  ): Promise<ApiResult<NotificationItem[]>> {
    return api.get(NOTIFICATION_ROUTES.LIST, {
      query: {
        ...(params?.cursor ? { cursor: params.cursor } : {}),
        limit: params?.limit ?? DEFAULT_PAGE_LIMIT,
        ...(params?.category ? { category: params.category } : {}),
        ...(params?.unreadOnly ? { unreadOnly: true } : {}),
      },
    }) as Promise<ApiResult<NotificationItem[]>>;
  },

  getUnreadCount(): Promise<ApiResult<NotificationUnreadCountResponse>> {
    return api.get(NOTIFICATION_ROUTES.UNREAD_COUNT, {
      silent: true,
    }) as Promise<ApiResult<NotificationUnreadCountResponse>>;
  },

  markAsRead(id: string): Promise<ApiResult<MarkNotificationReadResponse>> {
    return api.patch(NOTIFICATION_ROUTES.MARK_READ, {
      params: { id },
      silent: true,
    }) as Promise<ApiResult<MarkNotificationReadResponse>>;
  },

  markAllAsRead(
    category?: NotificationCategory,
  ): Promise<ApiResult<MarkAllNotificationsReadResponse>> {
    return api.post(NOTIFICATION_ROUTES.READ_ALL, {
      body: category ? { category } : {},
    }) as Promise<ApiResult<MarkAllNotificationsReadResponse>>;
  },
};
