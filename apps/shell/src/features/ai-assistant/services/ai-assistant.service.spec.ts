import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@ecom/api";
import {
  AI_CHAT_ROUTES,
  AI_SSE_HEADERS,
  AI_STREAM_EVENTS,
  AI_TOOL_NAMES,
  AI_UPSTREAM_EVENTS,
} from "../constants/ai-assistant.constants.ts";
import { resetMemoryGuestId } from "../utils/guest-id.ts";
import { aiAssistantService } from "./ai-assistant.service.ts";

describe("aiAssistantService", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    resetMemoryGuestId();
  });

  it("uses guest endpoint without sessionId when unauthenticated and forwards session header + mapped events", async () => {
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

  it("uses customer endpoint with sessionId/images and supports GET stream reconnect", async () => {
    const postStreamSpy = vi
      .spyOn(api, "postStream")
      .mockResolvedValue(undefined);
    const streamSpy = vi.spyOn(api, "stream").mockResolvedValue(undefined);

    await aiAssistantService.sendMessageStream(
      {
        prompt: "Xem giỏ",
        sessionId: "sess-1",
        isAuthenticated: true,
        images: ["https://cdn.example.com/a.webp"],
      },
      { onEvent: vi.fn() },
    );
    expect(postStreamSpy).toHaveBeenCalledWith(
      AI_CHAT_ROUTES.USER_CHAT,
      expect.objectContaining({
        body: {
          prompt: "Xem giỏ",
          sessionId: "sess-1",
          images: ["https://cdn.example.com/a.webp"],
        },
        headers: undefined,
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

  it("routes stopTurn to user or guest endpoint with appropriate headers", async () => {
    const postSpy = vi
      .spyOn(api, "post")
      .mockResolvedValue({ data: { ok: true } } as never);

    await aiAssistantService.stopTurn({
      sessionId: "sess-1",
      messageId: "msg-1",
      isAuthenticated: true,
    });
    expect(postSpy).toHaveBeenCalledWith(AI_CHAT_ROUTES.USER_STOP, {
      body: { sessionId: "sess-1", messageId: "msg-1" },
      headers: undefined,
      silent: true,
    });

    await aiAssistantService.stopTurn({
      sessionId: "sess-g",
      messageId: "msg-g",
      isAuthenticated: false,
    });
    expect(postSpy).toHaveBeenLastCalledWith(AI_CHAT_ROUTES.GUEST_STOP, {
      body: { sessionId: "sess-g", messageId: "msg-g" },
      headers: { [AI_SSE_HEADERS.GUEST_ID]: expect.any(String) },
      silent: true,
    });
  });

  it("fetches and parses history messages, submits approveAction, and uploads image via FormData", async () => {
    const getSpy = vi.spyOn(api, "get").mockResolvedValueOnce({
      data: {
        turns: [
          { id: "t-1", role: "user", content: "Chào" },
          { id: "t-2", role: "assistant", content: "Chào bạn!" },
        ],
      },
    } as never);

    const history = await aiAssistantService.getHistory({
      sessionId: "sess-1",
      limit: 20,
    });
    expect(getSpy).toHaveBeenCalledWith(AI_CHAT_ROUTES.HISTORY, {
      query: { sessionId: "sess-1", limit: 20 },
      signal: undefined,
      silent: true,
    });
    expect(history).toEqual([
      { id: "t-1", role: "user", content: "Chào" },
      { id: "t-2", role: "assistant", content: "Chào bạn!" },
    ]);

    const postStreamSpy = vi
      .spyOn(api, "postStream")
      .mockResolvedValueOnce(undefined);
    await aiAssistantService.approveAction(
      {
        sessionId: "sess-1",
        messageId: "ckpt-1",
        action: "approve",
      },
      { onEvent: vi.fn() },
    );
    expect(postStreamSpy).toHaveBeenCalledWith(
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
      "/uploads/images",
      expect.objectContaining({
        query: { folder: "ai-chat" },
        body: expect.any(FormData),
        silent: true,
      }),
    );
  });
});
