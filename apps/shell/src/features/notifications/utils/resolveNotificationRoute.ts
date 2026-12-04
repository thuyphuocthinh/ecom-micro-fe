import {
  NOTIFICATION_ROUTE_MAPPERS,
  type NotificationRouteInput,
} from "../constants/notification.constants.ts";

export function resolveStorefrontNotificationRoute(
  item: NotificationRouteInput,
): string {
  return NOTIFICATION_ROUTE_MAPPERS[item.targetType]?.(item) ?? "/account";
}
