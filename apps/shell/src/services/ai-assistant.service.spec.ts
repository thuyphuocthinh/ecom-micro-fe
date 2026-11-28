import { describe, expect, it, vi, beforeEach } from "vitest";
import { api } from "@ecom/api";
import { aiAssistantService } from "./ai-assistant.service.ts";
import {
  AI_CHAT_ROUTES,
  AI_SSE_HEADERS,
  AI_STREAM_EVENTS,
  AI_TOOL_NAMES,
  AI_UI_COPY,
  AI_UPSTREAM_ERROR_PREFIX,
  AI_UPSTREAM_EVENTS,
} from "@/features/ai-assistant/constants/ai-assistant.constants.ts";

describe("aiAssistantService", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("uses guest endpoint without sessionId when unauthenticated and forwards session header", async () => {
    const postStreamSpy = vi
      .spyOn(api, "postStream")
      .mockImplementation(async (_path, options) => {
        options.onResponseHeaders?.(
          new Headers({ [AI_SSE_HEADERS.SESSION_ID]: "sess-guest-1" }),
        );
        options.onMessage("message", {
          type: AI_UPSTREAM_EVENTS.START,
          messageId: "msg-1",
        });
        options.onMessage("message", {
          type: AI_UPSTREAM_EVENTS.TEXT_DELTA,
          delta: "Xin chào",
        });
        options.onMessage("message", {
          type: AI_UPSTREAM_EVENTS.TOOL_OUTPUT,
          toolName: AI_TOOL_NAMES.SEARCH_PRODUCTS,
          output: { items: [] },
        });
      });

    const events: unknown[] = [];
    let capturedSid: string | undefined;

    await aiAssistantService.sendMessageStream(
      { prompt: "Tìm áo", isAuthenticated: false },
      {
        onSessionId: (sid) => {
          capturedSid = sid;
        },
        onEvent: (evt) => events.push(evt),
      },
    );

    expect(postStreamSpy).toHaveBeenCalledWith(
      AI_CHAT_ROUTES.GUEST_CHAT,
      expect.objectContaining({ body: { prompt: "Tìm áo" } }),
    );
    expect(capturedSid).toBe("sess-guest-1");
    expect(events).toEqual([
      { type: AI_STREAM_EVENTS.MESSAGE_STARTED, messageId: "msg-1" },
      { type: AI_STREAM_EVENTS.TEXT_DELTA, delta: "Xin chào" },
      {
        type: AI_STREAM_EVENTS.TOOL_FINISHED,
        toolName: AI_TOOL_NAMES.SEARCH_PRODUCTS,
        output: { items: [] },
      },
    ]);
  });

  it("uses customer endpoint with sessionId and supports GET stream reconnect", async () => {
    const postStreamSpy = vi
      .spyOn(api, "postStream")
      .mockResolvedValue(undefined);
    const streamSpy = vi.spyOn(api, "stream").mockResolvedValue(undefined);

    await aiAssistantService.sendMessageStream(
      { prompt: "Xem giỏ", sessionId: "sess-1", isAuthenticated: true },
      { onEvent: vi.fn() },
    );
    expect(postStreamSpy).toHaveBeenCalledWith(
      AI_CHAT_ROUTES.USER_CHAT,
      expect.objectContaining({
        body: { prompt: "Xem giỏ", sessionId: "sess-1" },
      }),
    );

    await aiAssistantService.reconnectStream(
      { sessionId: "sess-1", messageId: "msg-9" },
      { onEvent: vi.fn() },
    );
    expect(streamSpy).toHaveBeenCalledWith(
      AI_CHAT_ROUTES.RECONNECT_STREAM,
      expect.objectContaining({
        query: { sessionId: "sess-1", messageId: "msg-9" },
      }),
    );
  });

  it("maps valid data-reply, upstream error prefix, and ignores empty data-reply", async () => {
    vi.spyOn(api, "postStream").mockImplementation(async (_path, options) => {
      options.onMessage("message", {
        type: AI_UPSTREAM_EVENTS.DATA_REPLY,
        data: { messageId: "msg-1", text: "Mình đã tìm thấy 3 mẫu áo." },
      });
      options.onMessage("message", {
        type: AI_UPSTREAM_EVENTS.DATA_REPLY,
        data: {
          messageId: "msg-2",
          text: `${AI_UPSTREAM_ERROR_PREFIX}: OpenAI 429 insufficient credits`,
        },
      });
      options.onMessage("message", {
        type: AI_UPSTREAM_EVENTS.DATA_REPLY,
        data: { messageId: "msg-3", text: "   " },
      });
      options.onMessage("message", {
        type: AI_UPSTREAM_EVENTS.DATA_REPLY,
      });
    });

    const events: unknown[] = [];
    await aiAssistantService.sendMessageStream(
      { prompt: "Tìm áo", isAuthenticated: false },
      { onEvent: (evt) => events.push(evt) },
    );

    expect(events).toEqual([
      {
        type: AI_STREAM_EVENTS.TEXT_REPLACED,
        text: "Mình đã tìm thấy 3 mẫu áo.",
      },
      {
        type: AI_STREAM_EVENTS.STREAM_ERROR,
        message: AI_UI_COPY.DEFAULT_ERROR,
      },
    ]);
  });
});
