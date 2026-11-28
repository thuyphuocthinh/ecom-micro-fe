import { ApiError, CLIENT_ERROR_CODES, storefrontEvents } from "@ecom/api";
import { aiAssistantService } from "@/services/ai-assistant.service.ts";
import {
  AI_CART_MUTATING_TOOLS,
  AI_STREAM_EVENTS,
  AI_UI_COPY,
} from "../constants/ai-assistant.constants.ts";
import type { AiChatAction } from "./ai-chat.reducer.ts";
import type { AiStreamEvent } from "../types/ai-chat.types.ts";

export interface TurnExecutionContext {
  prompt: string;
  sessionId: string | null;
  isSignedIn: boolean;
  signal: AbortSignal;
  dispatch: (action: AiChatAction) => void;
}

function handleSideEffects(event: AiStreamEvent): void {
  if (
    event.type === AI_STREAM_EVENTS.TOOL_FINISHED &&
    AI_CART_MUTATING_TOOLS.has(event.toolName)
  ) {
    storefrontEvents.cart.emitChanged();
  }
}

export async function executeChatTurn(
  ctx: TurnExecutionContext,
): Promise<void> {
  let boundSessionId = ctx.sessionId;
  let boundMessageId: string | null = null;

  const forwardEvent = (event: AiStreamEvent) => {
    if (event.type === AI_STREAM_EVENTS.MESSAGE_STARTED) {
      boundMessageId = event.messageId;
    }
    handleSideEffects(event);
    ctx.dispatch({ type: "STREAM_EVENT", event });
  };

  try {
    await aiAssistantService.sendMessageStream(
      {
        prompt: ctx.prompt,
        sessionId: boundSessionId ?? undefined,
        isAuthenticated: ctx.isSignedIn,
      },
      {
        signal: ctx.signal,
        onSessionId: (sid) => {
          boundSessionId = sid;
          ctx.dispatch({ type: "SESSION_BOUND", sessionId: sid });
        },
        onEvent: forwardEvent,
      },
    );
  } catch (error) {
    if (ctx.signal.aborted) return;

    const canReconnect =
      error instanceof ApiError &&
      error.code === CLIENT_ERROR_CODES.NETWORK &&
      ctx.isSignedIn &&
      Boolean(boundSessionId) &&
      Boolean(boundMessageId);

    if (canReconnect && boundSessionId && boundMessageId) {
      try {
        ctx.dispatch({ type: "RECONNECT_STARTED" });
        await aiAssistantService.reconnectStream(
          { sessionId: boundSessionId, messageId: boundMessageId },
          { signal: ctx.signal, onEvent: forwardEvent },
        );
        ctx.dispatch({ type: "RECONNECT_SUCCEEDED" });
        return;
      } catch {
        // Rơi xuống hiển thị lỗi bên dưới nếu reconnect thất bại
      }
    }

    const message =
      error instanceof ApiError ? error.userMessage : AI_UI_COPY.DEFAULT_ERROR;
    ctx.dispatch({ type: "TURN_FAILED", errorMessage: message });
  }
}
