import { api } from "@ecom/api";
import {
  AI_CHAT_ROUTES,
  AI_SSE_HEADERS,
  AI_STREAM_EVENTS,
  AI_UI_COPY,
  AI_UPSTREAM_ERROR_PREFIX,
  AI_UPSTREAM_EVENTS,
} from "@/features/ai-assistant/constants/ai-assistant.constants.ts";
import type {
  AiChatSendParams,
  AiStreamEvent,
} from "@/features/ai-assistant/types/ai-chat.types.ts";

type UpstreamRecord = Record<string, unknown>;

/**
 * Chuyển frame `data-reply` từ Agents/core sang domain event của UI:
 * - Bỏ qua nếu text rỗng để không xóa mất delta đã stream trước đó.
 * - Map text bắt đầu bằng `AI_UPSTREAM_ERROR_PREFIX` sang thông báo lỗi thân thiện.
 */
function mapDataReplyEvent(evt: UpstreamRecord): AiStreamEvent | null {
  const payload =
    evt.data && typeof evt.data === "object"
      ? (evt.data as UpstreamRecord)
      : null;
  const text = typeof payload?.text === "string" ? payload.text : null;

  if (!text || text.trim().length === 0) {
    return null;
  }
  if (text.trimStart().startsWith(AI_UPSTREAM_ERROR_PREFIX)) {
    return {
      type: AI_STREAM_EVENTS.STREAM_ERROR,
      message: AI_UI_COPY.DEFAULT_ERROR,
    };
  }
  return {
    type: AI_STREAM_EVENTS.TEXT_REPLACED,
    text,
  };
}

const EVENT_MAPPERS: Record<
  string,
  (evt: UpstreamRecord) => AiStreamEvent | null
> = {
  [AI_UPSTREAM_EVENTS.START]: (evt) =>
    typeof evt.messageId === "string"
      ? { type: AI_STREAM_EVENTS.MESSAGE_STARTED, messageId: evt.messageId }
      : null,
  [AI_UPSTREAM_EVENTS.TEXT_DELTA]: (evt) =>
    typeof evt.delta === "string"
      ? { type: AI_STREAM_EVENTS.TEXT_DELTA, delta: evt.delta }
      : null,
  [AI_UPSTREAM_EVENTS.DATA_REPLY]: mapDataReplyEvent,
  [AI_UPSTREAM_EVENTS.TOOL_INPUT]: (evt) =>
    typeof evt.toolName === "string"
      ? { type: AI_STREAM_EVENTS.TOOL_STARTED, toolName: evt.toolName }
      : null,
  [AI_UPSTREAM_EVENTS.TOOL_OUTPUT]: (evt) =>
    typeof evt.toolName === "string"
      ? {
          type: AI_STREAM_EVENTS.TOOL_FINISHED,
          toolName: evt.toolName,
          output: evt.output,
        }
      : null,
  [AI_UPSTREAM_EVENTS.ERROR]: (evt) =>
    typeof evt.errorText === "string"
      ? { type: AI_STREAM_EVENTS.STREAM_ERROR, message: evt.errorText }
      : null,
};

function mapUpstreamChunk(
  raw: unknown,
  emit: (event: AiStreamEvent) => void,
): void {
  if (!raw || typeof raw !== "object") return;
  const record = raw as UpstreamRecord;
  const mapper =
    typeof record.type === "string" ? EVENT_MAPPERS[record.type] : undefined;
  const mapped = mapper?.(record);
  if (mapped) emit(mapped);
}

export const aiAssistantService = {
  sendMessageStream(
    params: AiChatSendParams,
    handlers: {
      signal?: AbortSignal;
      onSessionId?: (sessionId: string) => void;
      onEvent: (event: AiStreamEvent) => void;
    },
  ): Promise<void> {
    const path = params.isAuthenticated
      ? AI_CHAT_ROUTES.USER_CHAT
      : AI_CHAT_ROUTES.GUEST_CHAT;

    return api.postStream(path, {
      body: {
        prompt: params.prompt,
        ...(params.sessionId ? { sessionId: params.sessionId } : {}),
      },
      signal: handlers.signal,
      onResponseHeaders: (headers) => {
        const sid = headers.get(AI_SSE_HEADERS.SESSION_ID);
        if (sid) handlers.onSessionId?.(sid);
      },
      onMessage: (_event, data) => mapUpstreamChunk(data, handlers.onEvent),
    });
  },

  reconnectStream(
    params: { sessionId: string; messageId?: string },
    handlers: {
      signal?: AbortSignal;
      onEvent: (event: AiStreamEvent) => void;
    },
  ): Promise<void> {
    return api.stream(AI_CHAT_ROUTES.RECONNECT_STREAM, {
      query: {
        sessionId: params.sessionId,
        ...(params.messageId ? { messageId: params.messageId } : {}),
      },
      signal: handlers.signal,
      onMessage: (_event, data) => mapUpstreamChunk(data, handlers.onEvent),
    });
  },

  stopTurn(params: {
    sessionId: string;
    messageId: string;
    isAuthenticated: boolean;
  }): Promise<unknown> {
    const path = params.isAuthenticated
      ? AI_CHAT_ROUTES.USER_STOP
      : AI_CHAT_ROUTES.GUEST_STOP;

    const postUntyped = api.post as unknown as (
      route: string,
      options: {
        body: { sessionId: string; messageId: string };
        silent?: boolean;
      },
    ) => Promise<unknown>;

    return postUntyped(path, {
      body: {
        sessionId: params.sessionId,
        messageId: params.messageId,
      },
      silent: true,
    });
  },
};
