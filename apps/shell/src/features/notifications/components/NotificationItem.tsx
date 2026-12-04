import { Button, cx } from "@ecom/ui";
import { Icon } from "@/components/common/Icon.tsx";
import { formatRelativeNotificationTime } from "@/utils/format.ts";
import type { NotificationItem as NotificationRecord } from "@/types";
import {
  DEFAULT_NOTIFICATION_VISUAL,
  NOTIFICATION_CATEGORY_VISUALS,
} from "../constants/notification.constants.ts";
import { formatNotificationCopy } from "../utils/formatNotificationCopy.ts";

export interface NotificationItemProps {
  item: NotificationRecord;
  onSelect: (item: NotificationRecord) => void;
}

export function NotificationItem({ item, onSelect }: NotificationItemProps) {
  const isUnread = item.readAt === null;
  const copy = formatNotificationCopy(item);
  const visual =
    NOTIFICATION_CATEGORY_VISUALS[item.category] ?? DEFAULT_NOTIFICATION_VISUAL;

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      shape="control"
      align="between"
      wrap
      onClick={() => onSelect(item)}
      className={cx(
        "w-full items-start justify-start gap-3 px-4 py-3 h-auto rounded-none text-left font-normal leading-normal",
        isUnread
          ? "bg-brand-tint/40 hover:bg-brand-tint/65"
          : "bg-card hover:bg-canvas",
      )}
    >
      <span
        className={cx(
          "size-9 rounded-full shrink-0 inline-flex items-center justify-center mt-0.5",
          visual.badgeClass,
        )}
        aria-hidden="true"
      >
        <Icon name={visual.icon} size={18} />
      </span>

      <span className="min-w-0 flex-1 space-y-0.5 block">
        <span className="flex items-start justify-between gap-2">
          <span
            className={cx(
              "text-[13.5px] leading-snug line-clamp-1",
              isUnread ? "font-bold text-ink" : "font-semibold text-ink-2",
            )}
          >
            {copy.title}
          </span>
          {isUnread && (
            <span
              className="size-2 rounded-full bg-brand shrink-0 mt-1.5"
              aria-label="Chưa đọc"
            />
          )}
        </span>

        <span className="block text-[12.5px] text-muted leading-snug line-clamp-2">
          {copy.body}
        </span>

        <span className="block text-[11.5px] text-muted/80 pt-0.5">
          {formatRelativeNotificationTime(item.createdAt)}
        </span>
      </span>
    </Button>
  );
}
