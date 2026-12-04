import { renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { queryKeys } from "@/constants/queryKeys.ts";
import { SOCKET_EVENT } from "@/constants/socket.ts";
import { SocketContext } from "@/providers/socket-context.ts";
import type { NotificationItem } from "@/types";
import type { NotificationsInfiniteData } from "../utils/notification-cache.ts";
import { useNotificationSocketHandlers } from "./useNotificationSocketHandlers.ts";

function createMockSocket() {
  const handlers = new Map<string, (...args: unknown[]) => void>();
  const ioHandlers = new Map<string, (...args: unknown[]) => void>();
  return {
    on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
      handlers.set(event, cb);
    }),
    off: vi.fn((event: string) => {
      handlers.delete(event);
    }),
    io: {
      on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
        ioHandlers.set(event, cb);
      }),
      off: vi.fn((event: string) => {
        ioHandlers.delete(event);
      }),
    },
    trigger: (event: string, payload: unknown) =>
      handlers.get(event)?.(payload),
    triggerIo: (event: string) => ioHandlers.get(event)?.(),
  };
}

function makeCustomerNotification(
  overrides: Partial<NotificationItem> = {},
): NotificationItem {
  return {
    id: "ntf_1",
    scope: "CUSTOMER",
    category: "ORDER",
    type: "ORDER_SHIPPING",
    targetType: "ORDER",
    targetId: "ord_123",
    title: "Fallback title",
    body: "Fallback body",
    payload: { carrier: "GHN", trackingCode: "GHN01" },
    readAt: null,
    createdAt: "2026-12-03T10:00:00.000Z",
    ...overrides,
  };
}

function createWrapper(
  queryClient: QueryClient,
  mockSocket: ReturnType<typeof createMockSocket>,
) {
  return ({ children }: { children: ReactNode }) =>
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(
        SocketContext.Provider,
        {
          value: {
            socket: mockSocket as never,
            status: "connected",
            isReady: true,
          },
        },
        children,
      ),
    );
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("useNotificationSocketHandlers", () => {
  it("prepends CUSTOMER notification, dedupes repeats, invalidates domain queries, and opens toast action", () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const toastSpy = vi
      .spyOn(toast, "info")
      .mockImplementation(() => "toast-1");
    const mockSocket = createMockSocket();
    const onNavigate = vi.fn();

    queryClient.setQueryData<number>(queryKeys.notifications.unreadCount(), 2);
    queryClient.setQueryData<NotificationsInfiniteData>(
      queryKeys.notifications.list({}),
      {
        pageParams: [undefined],
        pages: [{ items: [], meta: { hasMore: false } }],
      },
    );

    renderHook(
      () =>
        useNotificationSocketHandlers({
          getPathname: () => "/account/profile",
          onNavigate,
        }),
      { wrapper: createWrapper(queryClient, mockSocket) },
    );

    const envelope = {
      event: SOCKET_EVENT.NOTIFICATION_NEW,
      timestamp: "2026-12-03T10:00:00.000Z",
      traceId: "tr-1",
      data: { notification: makeCustomerNotification() },
    };

    mockSocket.trigger(SOCKET_EVENT.NOTIFICATION_NEW, envelope);
    mockSocket.trigger(SOCKET_EVENT.NOTIFICATION_NEW, envelope);

    const cachedList = queryClient.getQueryData<NotificationsInfiniteData>(
      queryKeys.notifications.list({}),
    );
    expect(cachedList?.pages[0].items).toHaveLength(1);
    expect(cachedList?.pages[0].items[0].id).toBe("ntf_1");
    expect(
      queryClient.getQueryData(queryKeys.notifications.unreadCount()),
    ).toBe(3);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.orders.all,
    });
    expect(toastSpy).toHaveBeenCalledTimes(1);

    const toastOptions = toastSpy.mock.calls[0]?.[1] as {
      action?: { label: string; onClick: () => void };
    };
    toastOptions?.action?.onClick();
    expect(onNavigate).toHaveBeenCalledWith("/account/orders/ord_123");
  });

  it("ignores non-CUSTOMER notifications completely", () => {
    const queryClient = new QueryClient();
    const toastSpy = vi
      .spyOn(toast, "info")
      .mockImplementation(() => "toast-1");
    const mockSocket = createMockSocket();
    queryClient.setQueryData<number>(queryKeys.notifications.unreadCount(), 1);

    renderHook(() => useNotificationSocketHandlers(), {
      wrapper: createWrapper(queryClient, mockSocket),
    });

    mockSocket.trigger(SOCKET_EVENT.NOTIFICATION_NEW, {
      event: SOCKET_EVENT.NOTIFICATION_NEW,
      timestamp: "2026-12-03T10:00:00.000Z",
      traceId: "tr-2",
      data: { notification: makeCustomerNotification({ scope: "ADMIN" }) },
    });

    expect(
      queryClient.getQueryData(queryKeys.notifications.unreadCount()),
    ).toBe(1);
    expect(toastSpy).not.toHaveBeenCalled();
  });

  it("suppresses toast when already viewing the target detail page (anti-spam)", () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const toastSpy = vi
      .spyOn(toast, "info")
      .mockImplementation(() => "toast-1");
    const mockSocket = createMockSocket();

    queryClient.setQueryData<number>(queryKeys.notifications.unreadCount(), 0);

    renderHook(
      () =>
        useNotificationSocketHandlers({
          getPathname: () => "/account/support/tkt_1",
        }),
      { wrapper: createWrapper(queryClient, mockSocket) },
    );

    mockSocket.trigger(SOCKET_EVENT.NOTIFICATION_NEW, {
      event: SOCKET_EVENT.NOTIFICATION_NEW,
      timestamp: "2026-12-03T10:00:00.000Z",
      traceId: "tr-3",
      data: {
        notification: makeCustomerNotification({
          id: "ntf_sup_1",
          category: "SUPPORT",
          type: "SUPPORT_STAFF_REPLIED",
          targetType: "SUPPORT_TICKET",
          targetId: "tkt_1",
          payload: { ticketCode: "TK-01", preview: "Hi" },
        }),
      },
    });

    expect(
      queryClient.getQueryData(queryKeys.notifications.unreadCount()),
    ).toBe(1);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.support.detail("tkt_1"),
    });
    expect(toastSpy).not.toHaveBeenCalled();
  });

  it("syncs read, read_all across tabs and invalidates notifications on reconnect", () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const mockSocket = createMockSocket();

    const item = makeCustomerNotification({ id: "ntf_10", readAt: null });
    queryClient.setQueryData<number>(queryKeys.notifications.unreadCount(), 2);
    queryClient.setQueryData<NotificationsInfiniteData>(
      queryKeys.notifications.list({}),
      {
        pageParams: [undefined],
        pages: [{ items: [item], meta: { hasMore: false } }],
      },
    );

    renderHook(() => useNotificationSocketHandlers(), {
      wrapper: createWrapper(queryClient, mockSocket),
    });

    mockSocket.trigger(SOCKET_EVENT.NOTIFICATION_READ, {
      event: SOCKET_EVENT.NOTIFICATION_READ,
      timestamp: "2026-12-03T10:05:00.000Z",
      traceId: "tr-4",
      data: {
        scope: "CUSTOMER",
        notificationId: "ntf_10",
        readAt: "2026-12-03T10:05:00.000Z",
        unreadCount: 1,
      },
    });

    const afterSingle = queryClient.getQueryData<NotificationsInfiniteData>(
      queryKeys.notifications.list({}),
    );
    expect(afterSingle?.pages[0].items[0].readAt).toBe(
      "2026-12-03T10:05:00.000Z",
    );
    expect(
      queryClient.getQueryData(queryKeys.notifications.unreadCount()),
    ).toBe(1);

    mockSocket.trigger(SOCKET_EVENT.NOTIFICATION_READ_ALL, {
      event: SOCKET_EVENT.NOTIFICATION_READ_ALL,
      timestamp: "2026-12-03T10:06:00.000Z",
      traceId: "tr-5",
      data: {
        scope: "CUSTOMER",
        category: null,
        readAt: "2026-12-03T10:06:00.000Z",
        unreadCount: 0,
      },
    });
    expect(
      queryClient.getQueryData(queryKeys.notifications.unreadCount()),
    ).toBe(0);

    mockSocket.triggerIo("reconnect");
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.notifications.all,
    });
  });

  it("suppresses ORDER_CREATED toast on /checkout/success?orderId=... while updating cache", () => {
    const queryClient = new QueryClient();
    const toastSpy = vi
      .spyOn(toast, "info")
      .mockImplementation(() => "toast-1");
    const mockSocket = createMockSocket();
    queryClient.setQueryData<number>(queryKeys.notifications.unreadCount(), 0);

    renderHook(
      () =>
        useNotificationSocketHandlers({
          getPathname: () => "/checkout/success?orderId=ord_123",
        }),
      { wrapper: createWrapper(queryClient, mockSocket) },
    );

    mockSocket.trigger(SOCKET_EVENT.NOTIFICATION_NEW, {
      event: SOCKET_EVENT.NOTIFICATION_NEW,
      timestamp: "2026-12-03T10:00:00.000Z",
      traceId: "tr-checkout-1",
      data: {
        notification: makeCustomerNotification({
          id: "ntf_created",
          type: "ORDER_CREATED",
          targetId: "ord_123",
        }),
      },
    });

    expect(toastSpy).not.toHaveBeenCalled();
    expect(
      queryClient.getQueryData<number>(queryKeys.notifications.unreadCount()),
    ).toBe(1);
  });
});
