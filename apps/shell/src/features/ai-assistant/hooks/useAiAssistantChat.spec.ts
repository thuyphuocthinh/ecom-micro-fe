import { createElement, type ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, CLIENT_ERROR_CODES, storefrontEvents } from "@ecom/api";
import { AuthContext, type AuthStatus } from "@/features/auth/auth-context.ts";
import {
  AI_SESSION_STORAGE_PREFIX,
  AI_STREAM_EVENTS,
  AI_TOOL_NAMES,
} from "../constants/ai-assistant.constants.ts";
import { aiAssistantService } from "../services/ai-assistant.service.ts";
import { useAiAssistantChat } from "./useAiAssistantChat.ts";

function makeWrapper(status: AuthStatus, displayName?: string) {
  return ({ children }: { children: ReactNode }) =>
    createElement(
      AuthContext.Provider,
      {
        value: {
          status,
          user:
            status === "signedIn"
              ? ({ id: "u1", displayName: displayName ?? "Minh Anh" } as never)
              : null,
          login: vi.fn(),
          logout: vi.fn(),
        },
      },
      children,
    );
}

describe("useAiAssistantChat", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it("emits cart:changed when add_to_cart finishes and reconnects on network drop", async () => {
    const cartListener = vi.fn();
    const unsub = storefrontEvents.cart.onChanged(cartListener);

    vi.spyOn(aiAssistantService, "sendMessageStream").mockImplementationOnce(
      async (_params, handlers) => {
        handlers.onSessionId?.("sess-a");
        handlers.onEvent({
          type: AI_STREAM_EVENTS.MESSAGE_STARTED,
          messageId: "msg-a",
        });
        handlers.onEvent({
          type: AI_STREAM_EVENTS.TOOL_FINISHED,
          toolName: AI_TOOL_NAMES.ADD_TO_CART,
          output: { added: true },
        });
        throw new ApiError({
          status: 0,
          code: CLIENT_ERROR_CODES.NETWORK,
          message: "Lost connection",
        });
      },
    );

    const reconnectSpy = vi
      .spyOn(aiAssistantService, "reconnectStream")
      .mockImplementationOnce(async (_params, handlers) => {
        handlers.onEvent({
          type: AI_STREAM_EVENTS.TEXT_DELTA,
          delta: "Đã thêm vào giỏ!",
        });
      });

    const { result } = renderHook(() => useAiAssistantChat(), {
      wrapper: makeWrapper("signedIn", "Minh Anh"),
    });

    await act(async () => {
      await result.current.sendMessage("Thêm giúp mình vào giỏ");
    });

    expect(cartListener).toHaveBeenCalledTimes(1);
    expect(reconnectSpy).toHaveBeenCalledWith(
      { sessionId: "sess-a", messageId: "msg-a", isAuthenticated: true },
      expect.any(Object),
    );
    expect(result.current.reconnectNotice).toBeTruthy();
    expect(result.current.messages.at(-1)?.content).toBe("Đã thêm vào giỏ!");
    unsub();
  });

  it("resets conversation cleanly when auth transitions from signedIn to guest", async () => {
    vi.spyOn(aiAssistantService, "sendMessageStream").mockImplementationOnce(
      async (_params, handlers) => {
        handlers.onSessionId?.("sess-private");
        handlers.onEvent({
          type: AI_STREAM_EVENTS.TEXT_DELTA,
          delta: "Đơn của bạn...",
        });
      },
    );

    let authStatus: AuthStatus = "signedIn";
    const { result, rerender } = renderHook(() => useAiAssistantChat(), {
      wrapper: ({ children }) =>
        makeWrapper(authStatus, "Minh Anh")({ children }),
    });

    await act(async () => {
      await result.current.sendMessage("Xem đơn hàng");
    });
    expect(result.current.messages.length).toBeGreaterThan(1);

    authStatus = "guest";
    rerender();

    expect(result.current.isSignedIn).toBe(false);
    expect(result.current.messages).toHaveLength(1);
    expect(result.current.messages[0].showStarters).toBe(true);
  });

  it("aborts active stream and calls stopTurn when stopGenerating is called", async () => {
    let capturedSignal: AbortSignal | undefined;
    let resolvePending!: () => void;

    vi.spyOn(aiAssistantService, "sendMessageStream").mockImplementationOnce(
      async (_params, handlers) => {
        capturedSignal = handlers.signal;
        handlers.onSessionId?.("sess-stop");
        handlers.onEvent({
          type: AI_STREAM_EVENTS.MESSAGE_STARTED,
          messageId: "msg-stop",
        });
        await new Promise<void>((resolve) => {
          resolvePending = resolve;
          handlers.signal?.addEventListener("abort", () => resolve(), {
            once: true,
          });
        });
      },
    );

    const stopTurnSpy = vi
      .spyOn(aiAssistantService, "stopTurn")
      .mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useAiAssistantChat(), {
      wrapper: makeWrapper("guest"),
    });

    let pendingSend!: Promise<void>;
    act(() => {
      pendingSend = result.current.sendMessage("Tìm áo khoác");
    });

    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.isStreaming).toBe(true);

    act(() => {
      result.current.stopGenerating();
    });

    expect(capturedSignal?.aborted).toBe(true);
    expect(result.current.isStreaming).toBe(false);
    expect(stopTurnSpy).toHaveBeenCalledWith({
      sessionId: "sess-stop",
      messageId: "msg-stop",
      isAuthenticated: false,
    });

    resolvePending?.();
    await act(async () => {
      await pendingSend;
    });
  });

  it("retries failed prompt in the same session without wiping prior conversation", async () => {
    const sendSpy = vi
      .spyOn(aiAssistantService, "sendMessageStream")
      .mockImplementationOnce(async (_params, handlers) => {
        handlers.onSessionId?.("sess-keep");
        handlers.onEvent({
          type: AI_STREAM_EVENTS.TEXT_DELTA,
          delta: "Chào bạn!",
        });
      })
      .mockRejectedValueOnce(
        new ApiError({
          status: 500,
          code: "SYS-500",
          message: "Temporary error",
        }),
      )
      .mockImplementationOnce(async (_params, handlers) => {
        handlers.onEvent({
          type: AI_STREAM_EVENTS.TEXT_DELTA,
          delta: "Đã kiểm tra đơn thành công.",
        });
      });

    const { result } = renderHook(() => useAiAssistantChat(), {
      wrapper: makeWrapper("signedIn", "Minh Anh"),
    });

    await act(async () => {
      await result.current.sendMessage("Xin chào");
    });
    await act(async () => {
      await result.current.sendMessage("Kiểm tra đơn");
    });
    expect(result.current.messages.at(-1)?.errorMessage).toBeTruthy();

    await act(async () => {
      await result.current.retryLastFailed();
    });

    expect(sendSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        prompt: "Kiểm tra đơn",
        sessionId: "sess-keep",
        isAuthenticated: true,
      }),
      expect.any(Object),
    );
    expect(result.current.messages[2].content).toBe("Chào bạn!");
    expect(result.current.messages.at(-1)?.content).toBe(
      "Đã kiểm tra đơn thành công.",
    );
  });

  it("hydrates persisted customer session history from sessionStorage on mount", async () => {
    sessionStorage.setItem(`${AI_SESSION_STORAGE_PREFIX}u1`, "sess-saved-1");
    const historySpy = vi
      .spyOn(aiAssistantService, "getHistory")
      .mockResolvedValueOnce([
        { id: "h-1", role: "user", content: "Áo khoác nam" },
        { id: "h-2", role: "assistant", content: "Có 3 mẫu áo khoác nam." },
      ]);

    const { result } = renderHook(() => useAiAssistantChat(), {
      wrapper: makeWrapper("signedIn", "Minh Anh"),
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(historySpy).toHaveBeenCalledWith(
      expect.objectContaining({ sessionId: "sess-saved-1" }),
    );
    expect(result.current.messages).toHaveLength(3);
    expect(result.current.messages[2].content).toBe("Có 3 mẫu áo khoác nam.");
  });

  it("preserves sessionStorage and hydrates history on initial checking -> signedIn reload transition", async () => {
    sessionStorage.setItem(`${AI_SESSION_STORAGE_PREFIX}u1`, "sess-reload-1");
    const historySpy = vi
      .spyOn(aiAssistantService, "getHistory")
      .mockResolvedValueOnce([
        { id: "h-1", role: "user", content: "Giỏ hàng của tôi" },
        { id: "h-2", role: "assistant", content: "Bạn có 2 sản phẩm." },
      ]);

    let authStatus: AuthStatus = "checking";
    const { result, rerender } = renderHook(() => useAiAssistantChat(), {
      wrapper: ({ children }) =>
        makeWrapper(authStatus, "Minh Anh")({ children }),
    });

    authStatus = "signedIn";
    rerender();

    await act(async () => {
      await Promise.resolve();
    });

    expect(sessionStorage.getItem(`${AI_SESSION_STORAGE_PREFIX}u1`)).toBe(
      "sess-reload-1",
    );
    expect(historySpy).toHaveBeenCalledWith(
      expect.objectContaining({ sessionId: "sess-reload-1" }),
    );
    expect(result.current.messages).toHaveLength(3);
    expect(result.current.messages[2].content).toBe("Bạn có 2 sản phẩm.");
  });

  it("handles HITL data-approval and submits decideApproval with checkpoint messageId", async () => {
    vi.spyOn(aiAssistantService, "sendMessageStream").mockImplementationOnce(
      async (_params, handlers) => {
        handlers.onSessionId?.("sess-hitl");
        handlers.onEvent({
          type: AI_STREAM_EVENTS.MESSAGE_STARTED,
          messageId: "start-msg-1",
        });
        handlers.onEvent({
          type: AI_STREAM_EVENTS.APPROVAL_REQUESTED,
          rawPayload: {
            type: "data-approval",
            data: {
              messageId: "ckpt-approval-1",
              tool: AI_TOOL_NAMES.CANCEL_MY_ORDER,
              friendlySummary: "Hủy đơn #ORD-99",
            },
          },
        });
      },
    );

    const approveSpy = vi
      .spyOn(aiAssistantService, "approveAction")
      .mockImplementationOnce(async (_params, handlers) => {
        handlers.onEvent({
          type: AI_STREAM_EVENTS.TEXT_DELTA,
          delta: "Đã hủy đơn #ORD-99 thành công.",
        });
      });

    const { result } = renderHook(() => useAiAssistantChat(), {
      wrapper: makeWrapper("signedIn", "Minh Anh"),
    });

    await act(async () => {
      await result.current.sendMessage("Hủy đơn #ORD-99 giúp mình");
    });

    const assistantMsg = result.current.messages.at(-1)!;
    expect(assistantMsg.approval?.messageId).toBe("ckpt-approval-1");
    expect(assistantMsg.approval?.status).toBe("pending");

    await act(async () => {
      await result.current.decideApproval(
        assistantMsg.id,
        assistantMsg.approval!,
        "approve",
      );
    });

    expect(approveSpy).toHaveBeenCalledWith(
      {
        sessionId: "sess-hitl",
        messageId: "ckpt-approval-1",
        action: "approve",
      },
      expect.any(Object),
    );
    expect(result.current.messages.at(-1)?.approval?.status).toBe("approved");
    expect(result.current.messages.at(-1)?.content).toContain(
      "Đã hủy đơn #ORD-99 thành công.",
    );
  });
});
