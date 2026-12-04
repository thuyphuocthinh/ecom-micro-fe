import {
  NOTIFICATION_COPY_MAPPERS,
  type NotificationCopy,
  type NotificationCopyInput,
} from "../constants/notification.constants.ts";

export type { NotificationCopy };

export function formatNotificationCopy(
  item: NotificationCopyInput,
): NotificationCopy {
  return (
    NOTIFICATION_COPY_MAPPERS[item.type]?.(item) ?? {
      title: item.title,
      body: item.body,
    }
  );
}
