import { Button, Spinner } from "@ecom/ui";
import { Icon } from "@/components/common/Icon.tsx";
import type { NotificationItem as NotificationRecord } from "@/types";
import type { NotificationListState } from "../hooks/useNotificationPopover.ts";
import { NotificationItem } from "./NotificationItem.tsx";

export interface NotificationPopoverBodyProps {
  listState: NotificationListState;
  items: NotificationRecord[];
  unreadOnly: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onSelect: (item: NotificationRecord) => void;
  onRetry: () => void;
  onLoadMore: () => void;
}

export function NotificationPopoverBody({
  listState,
  items,
  unreadOnly,
  hasNextPage,
  isFetchingNextPage,
  onSelect,
  onRetry,
  onLoadMore,
}: NotificationPopoverBodyProps) {
  switch (listState) {
    case "loading":
      return (
        <div
          className="py-10 flex items-center justify-center"
          role="status"
          aria-label="Đang tải thông báo"
        >
          <Spinner className="size-6 text-brand" />
        </div>
      );

    case "error":
      return (
        <div className="py-8 px-4 text-center space-y-3">
          <p className="text-sm text-muted">
            Không thể tải danh sách thông báo. Vui lòng thử lại.
          </p>
          <Button type="button" size="sm" variant="secondary" onClick={onRetry}>
            Thử lại
          </Button>
        </div>
      );

    case "empty":
      return (
        <div className="py-10 px-4 text-center space-y-2">
          <div className="size-11 rounded-full bg-canvas text-muted mx-auto flex items-center justify-center">
            <Icon name="bell" size={20} />
          </div>
          <p className="text-sm font-medium text-ink-2">
            {unreadOnly ? "Bạn đã đọc hết thông báo" : "Chưa có thông báo nào"}
          </p>
        </div>
      );

    case "ready":
      return (
        <>
          {items.map((item) => (
            <NotificationItem key={item.id} item={item} onSelect={onSelect} />
          ))}
          {hasNextPage && (
            <div className="p-2.5 text-center bg-card">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                loading={isFetchingNextPage}
                onClick={onLoadMore}
                className="w-full text-brand"
              >
                Xem thêm
              </Button>
            </div>
          )}
        </>
      );
  }
}
