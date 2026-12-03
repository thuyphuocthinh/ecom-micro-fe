import { api, type AiChatSessionSummaryDto, type ApiResult } from "@ecom/api";
import { uploadService } from "@/services/upload.service.ts";
import {
  AI_CHAT_ROUTES,
  AI_SSE_HEADERS,
} from "../constants/ai-assistant.constants.ts";
import type {
  AiChatMessage,
  AiChatSendParams,
  AiStreamEvent,
  AiUploadedImage,
} from "../types/ai-chat.types.ts";
import { buildGuestHeaders } from "../utils/guest-id.ts";
import { createUpstreamChunkMapper } from "../utils/map-upstream-chunk.ts";
import { parseHistoryMessages } from "../utils/parse-history.ts";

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
    const options = {
      body: {
        sessionId: params.sessionId,
        messageId: params.messageId,
      },
      headers: buildGuestHeaders(params.isAuthenticated),
      silent: true,
    };

    return params.isAuthenticated
      ? api.post(AI_CHAT_ROUTES.USER_STOP, options)
      : api.post(AI_CHAT_ROUTES.GUEST_STOP, options);
  },

  async getHistory(params: {
    sessionId: string;
    limit?: number;
    signal?: AbortSignal;
  }): Promise<AiChatMessage[]> {
    const result = await api.get(AI_CHAT_ROUTES.HISTORY, {
      query: {
        sessionId: params.sessionId,
        ...(params.limit !== undefined ? { limit: params.limit } : {}),
      },
      signal: params.signal,
      silent: true,
    });
    return parseHistoryMessages(result.data, params.sessionId);
  },

  listSessions(params?: {
    q?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResult<AiChatSessionSummaryDto[]>> {
    return api.get(AI_CHAT_ROUTES.SESSIONS, {
      query: {
        ...(params?.q ? { q: params.q } : {}),
        page: params?.page,
        limit: params?.limit,
      },
    });
  },

  async renameSession(
    sessionId: string,
    title: string,
  ): Promise<AiChatSessionSummaryDto> {
    const res = await api.patch(AI_CHAT_ROUTES.SESSION_BY_ID, {
      params: { sessionId },
      body: { title },
    });
    return res.data;
  },

  async archiveSession(sessionId: string): Promise<void> {
    await api.delete(AI_CHAT_ROUTES.SESSION_BY_ID, {
      params: { sessionId },
    });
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

  uploadImage(file: File): Promise<AiUploadedImage> {
    return uploadService.uploadImage(file, "ai-chat", { silent: true });
  },
};
