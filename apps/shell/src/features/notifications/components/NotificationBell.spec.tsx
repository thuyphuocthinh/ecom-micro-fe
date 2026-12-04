import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { notificationService } from "@/services/notification.service.ts";
import type { NotificationItem } from "@/types";
import { NotificationBell } from "./NotificationBell.tsx";

function LocationDisplay() {
  const location = useLocation();
  return (
    <div data-testid="location-display">
      {location.pathname + location.search}
    </div>
  );
}

function makeItem(overrides: Partial<NotificationItem> = {}): NotificationItem {
  return {
    id: "ntf_1",
    scope: "CUSTOMER",
    category: "ORDER",
    type: "ORDER_DELIVERED",
    targetType: "ORDER",
    targetId: "ord_1001",
    title: "Giao hàng thành công",
    body: "Đơn đã giao.",
    payload: {},
    readAt: null,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

function renderBell(initialUrl = "/") {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  // Intentionally omit SocketProvider to verify Header/Bell decoupling (AC-4)
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialUrl]}>
        <NotificationBell />
        <Routes>
          <Route path="*" element={<LocationDisplay />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("NotificationBell (AC-4)", () => {
  it("renders unread count badge including 99+ cap without SocketProvider", async () => {
    vi.spyOn(notificationService, "getUnreadCount").mockResolvedValue({
      data: { unreadCount: 120 },
      replayed: false,
    });

    renderBell();

    expect(await screen.findByText("99+")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Thông báo (120 chưa đọc)" }),
    ).toBeInTheDocument();
  });

  it("shows loading, error + retry, empty, and paginated success states", async () => {
    const user = userEvent.setup();
    vi.spyOn(notificationService, "getUnreadCount").mockResolvedValue({
      data: { unreadCount: 2 },
      replayed: false,
    });

    let rejectFirst!: (err: Error) => void;
    const listSpy = vi
      .spyOn(notificationService, "listNotifications")
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectFirst = reject;
          }) as never,
      )
      .mockResolvedValueOnce({
        data: [makeItem({ id: "ntf_p1", targetId: "ord_1" })],
        meta: { hasMore: true, nextCursor: "cur_2" },
        replayed: false,
      })
      .mockResolvedValueOnce({
        data: [makeItem({ id: "ntf_p2", targetId: "ord_2" })],
        meta: { hasMore: false, nextCursor: null },
        replayed: false,
      });

    renderBell();
    await user.click(screen.getByRole("button", { name: /thông báo/i }));

    expect(
      screen.getByRole("status", { name: "Đang tải thông báo" }),
    ).toBeInTheDocument();

    rejectFirst(new Error("Network error"));
    expect(
      await screen.findByText(/Không thể tải danh sách thông báo/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText(/#ORD_1/)).toBeInTheDocument();

    const loadMoreBtn = screen.getByRole("button", { name: "Xem thêm" });
    await user.click(loadMoreBtn);

    expect(await screen.findByText(/#ORD_2/)).toBeInTheDocument();
    expect(listSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ cursor: "cur_2" }),
    );
  });

  it("supports category tabs, unread filter empty copy, and Escape close", async () => {
    const user = userEvent.setup();
    vi.spyOn(notificationService, "getUnreadCount").mockResolvedValue({
      data: { unreadCount: 0 },
      replayed: false,
    });
    const listSpy = vi
      .spyOn(notificationService, "listNotifications")
      .mockResolvedValue({
        data: [],
        meta: { hasMore: false, nextCursor: null },
        replayed: false,
      });

    renderBell();
    await user.click(screen.getByRole("button", { name: "Thông báo" }));

    expect(
      await screen.findByText("Chưa có thông báo nào"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Chưa đọc" }));
    expect(
      await screen.findByText("Bạn đã đọc hết thông báo"),
    ).toBeInTheDocument();
    expect(listSpy).toHaveBeenLastCalledWith({ limit: 15, unreadOnly: true });

    await user.click(screen.getByRole("tab", { name: "Voucher" }));
    await waitFor(() =>
      expect(listSpy).toHaveBeenLastCalledWith({
        category: "VOUCHER",
        limit: 15,
        unreadOnly: true,
      }),
    );

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("marks unread notification as read on click, closes popover, and navigates", async () => {
    const user = userEvent.setup();
    vi.spyOn(notificationService, "getUnreadCount").mockResolvedValue({
      data: { unreadCount: 2 },
      replayed: false,
    });
    vi.spyOn(notificationService, "listNotifications").mockResolvedValue({
      data: [
        makeItem({
          id: "ntf_v1",
          category: "VOUCHER",
          type: "VOUCHER_PUBLISHED",
          targetType: "VOUCHER",
          targetId: "v_1",
          payload: {
            voucherCode: "SALE20",
            voucherName: "Ưu đãi cuối năm",
            discountType: "PERCENTAGE",
            discountValue: 20,
            minOrderValue: 100000,
          },
        }),
      ],
      meta: { hasMore: false, nextCursor: null },
      replayed: false,
    });
    const markReadSpy = vi
      .spyOn(notificationService, "markAsRead")
      .mockResolvedValue({
        data: { id: "ntf_v1", readAt: "2026-12-03T10:10:00Z", unreadCount: 1 },
        replayed: false,
      });

    renderBell();
    await user.click(await screen.findByRole("button", { name: /2 chưa đọc/ }));

    await user.click(
      await screen.findByRole("button", { name: /Mã giảm giá mới: SALE20/i }),
    );
    expect(markReadSpy).toHaveBeenCalledWith("ntf_v1");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByTestId("location-display").textContent).toBe(
      "/account/vouchers?code=SALE20",
    );
  });

  it("marks all notifications as read when clicking Đánh dấu tất cả đã đọc", async () => {
    const user = userEvent.setup();
    vi.spyOn(notificationService, "getUnreadCount").mockResolvedValue({
      data: { unreadCount: 2 },
      replayed: false,
    });
    vi.spyOn(notificationService, "listNotifications").mockResolvedValue({
      data: [makeItem({ id: "ntf_1" })],
      meta: { hasMore: false, nextCursor: null },
      replayed: false,
    });
    const markAllSpy = vi
      .spyOn(notificationService, "markAllAsRead")
      .mockResolvedValue({
        data: { updatedCount: 2, unreadCount: 0 },
        replayed: false,
      });

    renderBell();
    await user.click(await screen.findByRole("button", { name: /2 chưa đọc/ }));

    await user.click(
      screen.getByRole("button", { name: "Đánh dấu tất cả đã đọc" }),
    );
    expect(markAllSpy).toHaveBeenCalledWith(undefined);
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Thông báo" }),
      ).toBeInTheDocument(),
    );
  });

  it("repositions popover cleanly within tablet and desktop viewports when header wraps or resizes", async () => {
    const user = userEvent.setup();
    vi.spyOn(notificationService, "getUnreadCount").mockResolvedValue({
      data: { unreadCount: 12 },
      replayed: false,
    });
    vi.spyOn(notificationService, "listNotifications").mockResolvedValue({
      data: [],
      meta: { hasMore: false, nextCursor: null },
      replayed: false,
    });

    const originalInnerWidth = window.innerWidth;
    let mockRect = {
      left: 170,
      right: 214,
      top: 72,
      bottom: 116,
      width: 44,
      height: 44,
      x: 170,
      y: 72,
      toJSON: () => ({}),
    } as DOMRect;
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(() => mockRect);

    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 768,
    });

    try {
      renderBell();
      await user.click(
        await screen.findByRole("button", { name: /12 chưa đọc/ }),
      );

      const dialog = screen.getByRole("dialog", { name: "Hộp thông báo" });
      expect(dialog.style.width).toBe("420px");
      expect(dialog.style.left).toBe("-158px"); // clamped at 12px left edge on wrapped tablet

      // Resize back to desktop with bell anchored near the right edge
      mockRect = {
        ...mockRect,
        left: 1100,
        right: 1144,
      } as DOMRect;
      Object.defineProperty(window, "innerWidth", {
        configurable: true,
        writable: true,
        value: 1280,
      });
      act(() => {
        window.dispatchEvent(new Event("resize"));
      });

      await waitFor(() => {
        expect(dialog.style.left).toBe("-376px");
      });
    } finally {
      rectSpy.mockRestore();
      Object.defineProperty(window, "innerWidth", {
        configurable: true,
        writable: true,
        value: originalInnerWidth,
      });
    }
  });
});
