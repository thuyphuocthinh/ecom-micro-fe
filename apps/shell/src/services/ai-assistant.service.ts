import { api } from "@ecom/api";
import {
  AI_CHAT_ROUTES,
  AI_GUEST_ID_STORAGE_KEY,
  AI_SSE_HEADERS,
  AI_STREAM_EVENTS,
  AI_UI_COPY,
  AI_UPSTREAM_ERROR_PREFIX,
  AI_UPSTREAM_EVENTS,
} from "@/features/ai-assistant/constants/ai-assistant.constants.ts";
import type {
  AiChatMessage,
  AiChatSendParams,
  AiStreamEvent,
  AiUploadedImage,
} from "@/features/ai-assistant/types/ai-chat.types.ts";
import { parseHistoryMessages } from "@/features/ai-assistant/utils/parse-history.ts";

let memoryGuestId: string | null = null;

function generateGuestId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
}

function getOrCreateGuestId(): string {
  try {
    if (typeof sessionStorage !== "undefined") {
      const existing = sessionStorage.getItem(AI_GUEST_ID_STORAGE_KEY);
      if (existing) return existing;
      const next = generateGuestId();
      sessionStorage.setItem(AI_GUEST_ID_STORAGE_KEY, next);
      return next;
    }
  } catch {
    // Fallback to in-memory ID when storage is blocked
  }
  if (!memoryGuestId) {
    memoryGuestId = generateGuestId();
  }
  return memoryGuestId;
}

function buildGuestHeaders(
  isAuthenticated: boolean,
): Record<string, string> | undefined {
  if (isAuthenticated) return undefined;
  return { [AI_SSE_HEADERS.GUEST_ID]: getOrCreateGuestId() };
}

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

function normalizeToolName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const colonIdx = trimmed.lastIndexOf(":");
  if (colonIdx >= 0 && colonIdx < trimmed.length - 1) {
    return trimmed.slice(colonIdx + 1).trim();
  }
  return trimmed;
}

function createUpstreamChunkMapper(emit: (event: AiStreamEvent) => void) {
  const toolNamesByCallId = new Map<string, string>();

  return (raw: unknown): void => {
    if (!raw || typeof raw !== "object") return;
    const record = raw as UpstreamRecord;
    const type = typeof record.type === "string" ? record.type : "";

    switch (type) {
      case AI_UPSTREAM_EVENTS.START:
        if (typeof record.messageId === "string") {
          emit({
            type: AI_STREAM_EVENTS.MESSAGE_STARTED,
            messageId: record.messageId,
          });
        }
        return;
      case AI_UPSTREAM_EVENTS.TEXT_DELTA:
        if (typeof record.delta === "string") {
          emit({
            type: AI_STREAM_EVENTS.TEXT_DELTA,
            delta: record.delta,
          });
        }
        return;
      case AI_UPSTREAM_EVENTS.DATA_REPLY: {
        const mapped = mapDataReplyEvent(record);
        if (mapped) emit(mapped);
        return;
      }
      case AI_UPSTREAM_EVENTS.DATA_APPROVAL:
        emit({
          type: AI_STREAM_EVENTS.APPROVAL_REQUESTED,
          rawPayload: record,
        });
        return;
      case AI_UPSTREAM_EVENTS.TOOL_INPUT: {
        const toolName = normalizeToolName(record.toolName);
        if (toolName) {
          if (typeof record.toolCallId === "string" && record.toolCallId) {
            toolNamesByCallId.set(record.toolCallId, toolName);
          }
          emit({ type: AI_STREAM_EVENTS.TOOL_STARTED, toolName });
        }
        return;
      }
      case AI_UPSTREAM_EVENTS.TOOL_OUTPUT: {
        const directName = normalizeToolName(record.toolName);
        const mappedName =
          typeof record.toolCallId === "string"
            ? toolNamesByCallId.get(record.toolCallId)
            : undefined;
        const toolName = directName ?? mappedName ?? null;
        if (toolName) {
          emit({
            type: AI_STREAM_EVENTS.TOOL_FINISHED,
            toolName,
            output: record.output,
          });
        }
        return;
      }
      case AI_UPSTREAM_EVENTS.ERROR:
        if (typeof record.errorText === "string") {
          emit({
            type: AI_STREAM_EVENTS.STREAM_ERROR,
            message: record.errorText,
          });
        }
        return;
    }
  };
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
    const handleChunk = createUpstreamChunkMapper(handlers.onEvent);

    return api.postStream(path, {
      body: {
        prompt: params.prompt,
        ...(params.sessionId ? { sessionId: params.sessionId } : {}),
        ...(params.images?.length ? { images: params.images } : {}),
      },
      headers: buildGuestHeaders(params.isAuthenticated),
      signal: handlers.signal,
      onResponseHeaders: (headers) => {
        const sid = headers.get(AI_SSE_HEADERS.SESSION_ID);
        if (sid) handlers.onSessionId?.(sid);
      },
      onMessage: (_event, data) => handleChunk(data),
    });
  },

  reconnectStream(
    params: {
      sessionId: string;
      messageId?: string;
      isAuthenticated?: boolean;
    },
    handlers: {
      signal?: AbortSignal;
      onEvent: (event: AiStreamEvent) => void;
    },
  ): Promise<void> {
    const isAuthenticated = params.isAuthenticated ?? true;
    const path = isAuthenticated
      ? AI_CHAT_ROUTES.RECONNECT_STREAM
      : AI_CHAT_ROUTES.GUEST_STREAM;
    const handleChunk = createUpstreamChunkMapper(handlers.onEvent);

    return api.stream(path, {
      query: {
        sessionId: params.sessionId,
        ...(params.messageId ? { messageId: params.messageId } : {}),
      },
      headers: buildGuestHeaders(isAuthenticated),
      signal: handlers.signal,
      onMessage: (_event, data) => handleChunk(data),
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
        headers?: Record<string, string>;
        silent?: boolean;
      },
    ) => Promise<unknown>;

    return postUntyped(path, {
      body: {
        sessionId: params.sessionId,
        messageId: params.messageId,
      },
      headers: buildGuestHeaders(params.isAuthenticated),
      silent: true,
    });
  },

  async getHistory(params: {
    sessionId: string;
    limit?: number;
    signal?: AbortSignal;
  }): Promise<AiChatMessage[]> {
    const getUntyped = api.get as unknown as (
      route: string,
      options: {
        query: Record<string, string | number>;
        signal?: AbortSignal;
        silent?: boolean;
      },
    ) => Promise<{ data: unknown }>;

    const result = await getUntyped(AI_CHAT_ROUTES.HISTORY, {
      query: {
        sessionId: params.sessionId,
        ...(params.limit !== undefined ? { limit: params.limit } : {}),
      },
      signal: params.signal,
      silent: true,
    });
    return parseHistoryMessages(result.data);
  },

  approveAction(
    params: {
      sessionId: string;
      messageId: string;
      action: "approve" | "reject";
    },
    handlers: {
      signal?: AbortSignal;
      onEvent: (event: AiStreamEvent) => void;
    },
  ): Promise<void> {
    const handleChunk = createUpstreamChunkMapper(handlers.onEvent);
    return api.postStream(AI_CHAT_ROUTES.APPROVE, {
      body: params,
      signal: handlers.signal,
      onMessage: (_event, data) => handleChunk(data),
    });
  },

  async uploadImage(file: File): Promise<AiUploadedImage> {
    const formData = new FormData();
    formData.append("file", file);

    const postUntyped = api.post as unknown as (
      route: string,
      options: { body: FormData; silent?: boolean },
    ) => Promise<{ data: AiUploadedImage }>;

    const result = await postUntyped(AI_CHAT_ROUTES.UPLOAD_IMAGE, {
      body: formData,
      silent: true,
    });
    return result.data;
  },
};
