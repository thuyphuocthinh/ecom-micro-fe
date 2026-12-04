import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import type { NotificationFilterTab, NotificationItem } from "@/types";
import {
  computePopoverPosition,
  type PopoverPositionStyle,
} from "../utils/popover-position.ts";
import { resolveStorefrontNotificationRoute } from "../utils/resolveNotificationRoute.ts";
import { useNotificationsQuery } from "./useNotificationsQuery.ts";
import { useUnreadNotificationCountQuery } from "./useUnreadNotificationCountQuery.ts";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "./useNotificationMutations.ts";

export type NotificationListState = "loading" | "error" | "empty" | "ready";

const DESKTOP_POPOVER_WIDTH = 420;

function resolveListState(
  isLoading: boolean,
  isError: boolean,
  count: number,
): NotificationListState {
  if (isLoading) return "loading";
  if (isError) return "error";
  if (count === 0) return "empty";
  return "ready";
}

export function useNotificationPopover() {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<NotificationFilterTab>("ALL");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [popoverLayout, setPopoverLayout] = useState<PopoverPositionStyle>({});

  const activeCategory = activeTab === "ALL" ? undefined : activeTab;

  const { data: unreadCount = 0 } = useUnreadNotificationCountQuery();
  const listQuery = useNotificationsQuery(
    { category: activeCategory, unreadOnly },
    { enabled: isOpen },
  );
  const markReadMutation = useMarkNotificationReadMutation();
  const markAllMutation = useMarkAllNotificationsReadMutation();

  const items = useMemo(
    () => listQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [listQuery.data],
  );

  useLayoutEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPopoverLayout(
        computePopoverPosition({
          anchorRect: rect,
          viewportWidth: window.innerWidth,
          preferredWidth: DESKTOP_POPOVER_WIDTH,
        }),
      );
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleSelectItem = (item: NotificationItem) => {
    if (item.readAt === null) {
      markReadMutation.mutate(item.id);
    }
    setIsOpen(false);
    void navigate(resolveStorefrontNotificationRoute(item));
  };

  return {
    containerRef,
    isOpen,
    popoverLayout,
    toggleOpen: () => setIsOpen((prev) => !prev),
    activeTab,
    setActiveTab,
    unreadOnly,
    toggleUnreadOnly: () => setUnreadOnly((prev) => !prev),
    unreadCount,
    badgeLabel: unreadCount > 99 ? "99+" : String(unreadCount),
    buttonAriaLabel:
      unreadCount > 0 ? `Thông báo (${unreadCount} chưa đọc)` : "Thông báo",
    items,
    listState: resolveListState(
      listQuery.isLoading,
      listQuery.isError,
      items.length,
    ),
    hasNextPage: Boolean(listQuery.hasNextPage),
    isFetchingNextPage: listQuery.isFetchingNextPage,
    fetchNextPage: () => void listQuery.fetchNextPage(),
    refetch: () => void listQuery.refetch(),
    markAllRead: () => markAllMutation.mutate(activeCategory),
    isMarkingAll: markAllMutation.isPending,
    handleSelectItem,
  };
}
