import { Button, Card } from "@ecom/ui";
import { Icon } from "@/components/common/Icon.tsx";
import { NOTIFICATION_FILTER_TABS } from "../constants/notification.constants.ts";
import { useNotificationPopover } from "../hooks/useNotificationPopover.ts";
import { NotificationPopoverBody } from "./NotificationPopoverBody.tsx";

export function NotificationBell() {
  const {
    containerRef,
    isOpen,
    popoverLayout,
    toggleOpen,
    activeTab,
    setActiveTab,
    unreadOnly,
    toggleUnreadOnly,
    unreadCount,
    badgeLabel,
    buttonAriaLabel,
    items,
    listState,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
    markAllRead,
    isMarkingAll,
    handleSelectItem,
  } = useNotificationPopover();

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        shape="control"
        aria-label={buttonAriaLabel}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={toggleOpen}
        className="relative text-ink"
      >
        <Icon name="bell" size={20} className="size-5" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="tnum absolute top-1.5 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-sale text-white text-[11px] font-bold inline-flex items-center justify-center leading-none"
          >
            {badgeLabel}
          </span>
        )}
      </Button>

      {isOpen && (
        <Card
          role="dialog"
          aria-label="Hộp thông báo"
          style={
            popoverLayout.left !== undefined
              ? { width: popoverLayout.width, left: popoverLayout.left }
              : undefined
          }
          className={`absolute top-full mt-2 z-50 w-[min(420px,calc(100vw-1.5rem))] max-w-[calc(100vw-1.5rem)] shadow-xl overflow-hidden ${
            popoverLayout.left === undefined ? "right-0" : ""
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3 border-b border-line">
            <h2 className="font-head font-bold text-[15px] text-ink">
              Thông báo
            </h2>
            <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
              <Button
                type="button"
                size="sm"
                shape="pill"
                variant={unreadOnly ? "primary" : "ghost"}
                aria-pressed={unreadOnly}
                onClick={toggleUnreadOnly}
                className="min-h-7 px-2.5 text-xs whitespace-nowrap"
              >
                Chưa đọc
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                loading={isMarkingAll}
                disabled={unreadCount === 0}
                onClick={markAllRead}
                className="min-h-7 px-2 text-xs text-brand whitespace-nowrap"
              >
                Đánh dấu tất cả đã đọc
              </Button>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Lọc loại thông báo"
            className="flex items-center gap-1.5 px-3 py-2 border-b border-line bg-canvas/60 overflow-x-auto"
          >
            {NOTIFICATION_FILTER_TABS.map((tab) => {
              const isSelected = activeTab === tab.key;
              return (
                <Button
                  key={tab.key}
                  type="button"
                  role="tab"
                  size="sm"
                  shape="pill"
                  variant={isSelected ? "primary" : "secondary"}
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.key)}
                  className="min-h-7 px-2.5 sm:px-3 text-xs shrink-0 whitespace-nowrap"
                >
                  {tab.label}
                </Button>
              );
            })}
          </div>

          <div className="max-h-[min(420px,calc(100dvh-13rem))] overflow-y-auto divide-y divide-line">
            <NotificationPopoverBody
              listState={listState}
              items={items}
              unreadOnly={unreadOnly}
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              onSelect={handleSelectItem}
              onRetry={refetch}
              onLoadMore={fetchNextPage}
            />
          </div>
        </Card>
      )}
    </div>
  );
}
