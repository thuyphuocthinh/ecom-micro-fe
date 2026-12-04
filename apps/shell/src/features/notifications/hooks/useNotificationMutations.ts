import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys.ts";
import { notificationService } from "@/services/notification.service.ts";
import type { NotificationCategory } from "@/types";
import {
  applyNotificationReadAllToCache,
  applyNotificationReadToCache,
} from "../utils/notification-cache.ts";

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) =>
      (await notificationService.markAsRead(id)).data,
    onSuccess: (res) => {
      applyNotificationReadToCache(queryClient, {
        notificationId: res.id,
        readAt: res.readAt,
        unreadCount: res.unreadCount,
      });
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (category?: NotificationCategory) =>
      (await notificationService.markAllAsRead(category)).data,
    onSuccess: (res, category) => {
      applyNotificationReadAllToCache(queryClient, {
        category: category ?? null,
        readAt: res.readAt ?? new Date().toISOString(),
        unreadCount: res.unreadCount,
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.lists(),
      });
    },
  });
}
