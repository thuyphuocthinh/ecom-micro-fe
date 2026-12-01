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
      expect.objectContaining({
        body: { prompt: "Tìm áo" },
        headers: {
          [AI_SSE_HEADERS.GUEST_ID]: expect.any(String),
        },
      }),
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
        headers: undefined,
      }),
    );

    await aiAssistantService.reconnectStream(
      { sessionId: "sess-guest", messageId: "msg-g1", isAuthenticated: false },
      { onEvent: vi.fn() },
    );
    expect(streamSpy).toHaveBeenCalledWith(
      AI_CHAT_ROUTES.GUEST_STREAM,
      expect.objectContaining({
        query: { sessionId: "sess-guest", messageId: "msg-g1" },
        headers: { [AI_SSE_HEADERS.GUEST_ID]: expect.any(String) },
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

  it("maps data-approval chunk, forwards images, submits approveAction, and uploads image via FormData", async () => {
    const postStreamSpy = vi
      .spyOn(api, "postStream")
      .mockImplementation(async (_path, options) => {
        options.onMessage("message", {
          type: AI_UPSTREAM_EVENTS.DATA_APPROVAL,
          data: {
            messageId: "ckpt-1",
            tool: AI_TOOL_NAMES.CANCEL_MY_ORDER,
            friendlySummary: "Hủy đơn hàng #ORD-1",
            preview: "orderId: ord-1",
          },
        });
      });

    const events: unknown[] = [];
    await aiAssistantService.sendMessageStream(
      {
        prompt: "Hủy giúp mình đơn #ORD-1",
        sessionId: "sess-1",
        isAuthenticated: true,
        images: ["https://cdn.example.com/a.webp"],
      },
      { onEvent: (evt) => events.push(evt) },
    );

    expect(postStreamSpy).toHaveBeenCalledWith(
      AI_CHAT_ROUTES.USER_CHAT,
      expect.objectContaining({
        body: {
          prompt: "Hủy giúp mình đơn #ORD-1",
          sessionId: "sess-1",
          images: ["https://cdn.example.com/a.webp"],
        },
      }),
    );
    expect(events).toEqual([
      {
        type: AI_STREAM_EVENTS.APPROVAL_REQUESTED,
        rawPayload: {
          type: AI_UPSTREAM_EVENTS.DATA_APPROVAL,
          data: {
            messageId: "ckpt-1",
            tool: AI_TOOL_NAMES.CANCEL_MY_ORDER,
            friendlySummary: "Hủy đơn hàng #ORD-1",
            preview: "orderId: ord-1",
          },
        },
      },
    ]);

    await aiAssistantService.approveAction(
      {
        sessionId: "sess-1",
        messageId: "ckpt-1",
        action: "approve",
      },
      { onEvent: vi.fn() },
    );
    expect(postStreamSpy).toHaveBeenLastCalledWith(
      AI_CHAT_ROUTES.APPROVE,
      expect.objectContaining({
        body: {
          sessionId: "sess-1",
          messageId: "ckpt-1",
          action: "approve",
        },
      }),
    );

    const postSpy = vi.spyOn(api, "post").mockResolvedValueOnce({
      data: {
        url: "https://cdn.example.com/uploaded.webp",
        mimeType: "image/webp",
        sizeBytes: 1024,
      },
    } as never);
    const file = new File([new Uint8Array([1, 2, 3])], "photo.webp", {
      type: "image/webp",
    });
    const uploaded = await aiAssistantService.uploadImage(file);
    expect(uploaded.url).toBe("https://cdn.example.com/uploaded.webp");
    expect(postSpy).toHaveBeenCalledWith(
      AI_CHAT_ROUTES.UPLOAD_IMAGE,
      expect.objectContaining({
        body: expect.any(FormData),
      }),
    );
  });

  it("resolves toolName on tool-output-available via toolCallId and strips provider prefix", async () => {
    vi.spyOn(api, "postStream").mockImplementationOnce(
      async (_path, options) => {
        options.onMessage("message", {
          type: AI_UPSTREAM_EVENTS.TOOL_INPUT,
          toolCallId: "tc-1",
          toolName: `ecom_customer:${AI_TOOL_NAMES.SEARCH_PRODUCTS}`,
        });
        options.onMessage("message", {
          type: AI_UPSTREAM_EVENTS.TOOL_OUTPUT,
          toolCallId: "tc-1",
          output: { items: [{ id: "p-1" }] },
        });
      },
    );

    const events: unknown[] = [];
    await aiAssistantService.sendMessageStream(
      { prompt: "Tìm áo", isAuthenticated: true },
      { onEvent: (evt) => events.push(evt) },
    );

    expect(events).toEqual([
      {
        type: AI_STREAM_EVENTS.TOOL_STARTED,
        toolName: AI_TOOL_NAMES.SEARCH_PRODUCTS,
      },
      {
        type: AI_STREAM_EVENTS.TOOL_FINISHED,
        toolName: AI_TOOL_NAMES.SEARCH_PRODUCTS,
        output: { items: [{ id: "p-1" }] },
      },
    ]);
  });
});
