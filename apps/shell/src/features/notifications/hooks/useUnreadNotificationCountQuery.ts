import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys.ts";
import { notificationService } from "@/services/notification.service.ts";

export function useUnreadNotificationCountQuery(options?: {
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: queryKeys.notifications.unreadCount(),
    queryFn: async () =>
      (await notificationService.getUnreadCount()).data?.unreadCount ?? 0,
    staleTime: 30_000,
    enabled: options?.enabled ?? true,
  });
}
