import {
  AI_STREAM_EVENTS,
  AI_UI_COPY,
} from "../constants/ai-assistant.constants.ts";
import { parseToolUiCard } from "./parse-tool-cards.ts";
import type { AiChatMessage, AiStreamEvent } from "../types/ai-chat.types.ts";

export type AiChatPhase = "idle" | "streaming" | "reconnecting";

export interface AiChatState {
  phase: AiChatPhase;
  sessionId: string | null;
  activeMessageId: string | null;
  activeTurnLocalId: string | null;
  reconnectNotice: string | null;
  messages: AiChatMessage[];
}

export type AiChatAction =
  | { type: "RESET"; greeting: string }
  | {
      type: "START_TURN";
      prompt: string;
      userMsgId: string;
      assistantMsgId: string;
    }
  | { type: "SESSION_BOUND"; sessionId: string }
  | { type: "STREAM_EVENT"; event: AiStreamEvent }
  | { type: "RECONNECT_STARTED" }
  | { type: "RECONNECT_SUCCEEDED" }
  | { type: "TURN_FAILED"; errorMessage: string }
  | { type: "TURN_FINISHED" };

export function createInitialChatState(
  isSignedIn: boolean,
  displayName?: string | null,
): AiChatState {
  const greeting = isSignedIn
    ? AI_UI_COPY.CUSTOMER_GREETING(displayName)
    : AI_UI_COPY.GUEST_GREETING;

  return {
    phase: "idle",
    sessionId: null,
    activeMessageId: null,
    activeTurnLocalId: null,
    reconnectNotice: null,
    messages: [
      {
        id: "welcome",
        role: "assistant",
        content: greeting,
        showStarters: true,
      },
    ],
  };
}

function patchActiveAssistant(
  state: AiChatState,
  updater: (msg: AiChatMessage) => AiChatMessage,
): AiChatMessage[] {
  const targetId = state.activeTurnLocalId;
  if (!targetId) return state.messages;
  return state.messages.map((m) => (m.id === targetId ? updater(m) : m));
}

function reduceStreamEvent(
  state: AiChatState,
  event: AiStreamEvent,
): AiChatState {
  switch (event.type) {
    case AI_STREAM_EVENTS.MESSAGE_STARTED:
      return { ...state, activeMessageId: event.messageId };
    case AI_STREAM_EVENTS.TEXT_DELTA:
      return {
        ...state,
        messages: patchActiveAssistant(state, (m) => ({
          ...m,
          content: m.content + event.delta,
        })),
      };
    case AI_STREAM_EVENTS.TEXT_REPLACED:
      return {
        ...state,
        messages: patchActiveAssistant(state, (m) => ({
          ...m,
          content: event.text,
        })),
      };
    case AI_STREAM_EVENTS.TOOL_FINISHED: {
      const card = parseToolUiCard(event.toolName, event.output);
      if (!card) return state;
      return {
        ...state,
        messages: patchActiveAssistant(state, (m) => ({
          ...m,
          productCards: card.productCards
            ? [...(m.productCards ?? []), ...card.productCards]
            : m.productCards,
          checkoutDraft: card.checkoutDraft ?? m.checkoutDraft,
        })),
      };
    }
    case AI_STREAM_EVENTS.STREAM_ERROR:
      return {
        ...state,
        messages: patchActiveAssistant(state, (m) => ({
          ...m,
          errorMessage: event.message,
        })),
      };
    default:
      return state;
  }
}

export function aiChatReducer(
  state: AiChatState,
  action: AiChatAction,
): AiChatState {
  switch (action.type) {
    case "RESET":
      return {
        phase: "idle",
        sessionId: null,
        activeMessageId: null,
        activeTurnLocalId: null,
        reconnectNotice: null,
        messages: [
          {
            id: `welcome-${Date.now()}`,
            role: "assistant",
            content: action.greeting,
            showStarters: true,
          },
        ],
      };
    case "START_TURN":
      return {
        ...state,
        phase: "streaming",
        activeMessageId: null,
        activeTurnLocalId: action.assistantMsgId,
        reconnectNotice: null,
        messages: [
          ...state.messages.map((m) =>
            m.showStarters ? { ...m, showStarters: false } : m,
          ),
          { id: action.userMsgId, role: "user", content: action.prompt },
          { id: action.assistantMsgId, role: "assistant", content: "" },
        ],
      };
    case "SESSION_BOUND":
      return { ...state, sessionId: action.sessionId };
    case "STREAM_EVENT":
      return reduceStreamEvent(state, action.event);
    case "RECONNECT_STARTED":
      return { ...state, phase: "reconnecting" };
    case "RECONNECT_SUCCEEDED":
      return { ...state, reconnectNotice: AI_UI_COPY.RECONNECT_RECOVERED };
    case "TURN_FAILED":
      return {
        ...state,
        messages: patchActiveAssistant(state, (m) => ({
          ...m,
          errorMessage: action.errorMessage,
        })),
      };
    case "TURN_FINISHED":
      return { ...state, phase: "idle" };
  }
}
