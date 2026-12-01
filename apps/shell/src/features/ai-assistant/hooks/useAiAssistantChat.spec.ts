import { createElement, type ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, CLIENT_ERROR_CODES, storefrontEvents } from "@ecom/api";
import { AuthContext, type AuthStatus } from "@/features/auth/auth-context.ts";
import { aiAssistantService } from "@/services/ai-assistant.service.ts";
import {
  AI_STREAM_EVENTS,
  AI_TOOL_NAMES,
} from "../constants/ai-assistant.constants.ts";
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
      { sessionId: "sess-a", messageId: "msg-a" },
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
});
