import { renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { queryKeys } from "@/constants/queryKeys.ts";
import { SOCKET_EVENT } from "@/constants/socket.ts";
import { SocketContext } from "@/providers/socket-context.ts";
import type { SupportTicketDetail } from "@/types";
import { useSupportSocketHandlers } from "./useSupportSocketHandlers.ts";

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

describe("useSupportSocketHandlers (Storefront)", () => {
  it("appends incoming message to detail cache without duplicating and invalidates lists", () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");
    const mockSocket = createMockSocket();

    queryClient.setQueryData<SupportTicketDetail>(
      queryKeys.support.detail("tkt_1"),
      {
        id: "tkt_1",
        ticketCode: "TK-001",
        orderId: null,
        aiSessionId: null,
        subject: "Test",
        category: "ORDER_ISSUE",
        priority: "NORMAL",
        status: "OPEN",
        version: 1,
        aiHandoverSummary: null,
        customer: { id: "u1", displayName: "A", email: "a@test.com" },
        assignedTo: null,
        messageCount: 1,
        lastRepliedAt: null,
        resolvedAt: null,
        createdAt: "2026-12-02T00:00:00Z",
        updatedAt: "2026-12-02T00:00:00Z",
        messages: [
          {
            id: "m1",
            senderType: "CUSTOMER",
            senderId: "u1",
            senderName: "A",
            body: "Hi",
            createdAt: "2026-12-02T00:00:00Z",
          },
        ],
      },
    );

    const wrapper = ({ children }: { children: ReactNode }) =>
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

    renderHook(() => useSupportSocketHandlers(), { wrapper });

    const envelope = {
      event: SOCKET_EVENT.SUPPORT_MESSAGE_NEW,
      timestamp: "2026-12-02T00:01:00Z",
      traceId: "tr-1",
      data: {
        ticketId: "tkt_1",
        version: 2,
        status: "WAITING_CUSTOMER",
        message: {
          id: "m2",
          senderType: "STAFF",
          senderId: "s1",
          senderName: "CSKH",
          body: "Hello!",
          attachments: ["https://cdn.example.com/1.webp"],
          createdAt: "2026-12-02T00:01:00Z",
        },
      },
    };

    mockSocket.trigger(SOCKET_EVENT.SUPPORT_MESSAGE_NEW, envelope);
    // Duplicate delivery is safely ignored
    mockSocket.trigger(SOCKET_EVENT.SUPPORT_MESSAGE_NEW, envelope);

    const updated = queryClient.getQueryData<SupportTicketDetail>(
      queryKeys.support.detail("tkt_1"),
    );
    expect(updated?.version).toBe(2);
    expect(updated?.status).toBe("WAITING_CUSTOMER");
    expect(updated?.messages).toHaveLength(2);
    expect(updated?.messages[1].attachments).toEqual([
      "https://cdn.example.com/1.webp",
    ]);
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.support.lists(),
    });
  });
});
