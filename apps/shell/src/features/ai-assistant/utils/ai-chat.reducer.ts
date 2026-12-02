import {
  AI_STREAM_EVENTS,
  AI_UI_COPY,
} from "../constants/ai-assistant.constants.ts";
import { parseApprovalRequest } from "./parse-approval-request.ts";
import { parseToolUiCard } from "./parse-tool-cards.ts";
import type {
  AiChatMessage,
  AiProductCardData,
  AiStreamEvent,
  AiSupportTicketCardData,
} from "../types/ai-chat.types.ts";

export type AiChatPhase = "idle" | "streaming" | "reconnecting";

export interface AiChatState {
  phase: AiChatPhase;
  sessionId: string | null;
  activeMessageId: string | null;
  activeTurnLocalId: string | null;
  activeTurnPrompt: string | null;
  activeTurnImages: string[];
  activeToolName: string | null;
  lastFailedPrompt: string | null;
  lastFailedImages: string[];
  reconnectNotice: string | null;
  messages: AiChatMessage[];
}

export type AiChatAction =
  | { type: "RESET"; greeting: string }
  | { type: "SYNC_GREETING"; greeting: string }
  | {
      type: "HYDRATE_HISTORY";
      sessionId: string;
      messages: AiChatMessage[];
    }
  | {
      type: "START_TURN";
      prompt: string;
      images?: string[];
      userMsgId: string;
      assistantMsgId: string;
    }
  | {
      type: "RETRY_TURN";
      prompt: string;
      images?: string[];
      userMsgId: string;
      assistantMsgId: string;
    }
  | {
      type: "APPROVAL_SUBMITTING";
      assistantLocalId: string;
      decision: "approve" | "reject";
    }
  | {
      type: "APPROVAL_SETTLED";
      assistantLocalId: string;
      status: "approved" | "rejected" | "pending";
    }
  | { type: "SESSION_BOUND"; sessionId: string }
  | { type: "STREAM_EVENT"; event: AiStreamEvent }
  | { type: "RECONNECT_STARTED" }
  | { type: "RECONNECT_SUCCEEDED" }
  | { type: "TURN_FAILED"; errorMessage: string }
  | { type: "TURN_FINISHED" }
  | { type: "APPEND_SUPPORT_TICKET"; ticket: AiSupportTicketCardData };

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
    activeTurnPrompt: null,
    activeTurnImages: [],
    activeToolName: null,
    lastFailedPrompt: null,
    lastFailedImages: [],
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

function dedupeProductCards(
  existing: AiProductCardData[] | undefined,
  incoming: AiProductCardData[],
): AiProductCardData[] {
  const seen = new Map<string, AiProductCardData>();
  for (const card of existing ?? []) {
    seen.set(card.id, card);
  }
  for (const card of incoming) {
    seen.set(card.id, card);
  }
  return [...seen.values()];
}

function dropTrailingFailedTurn(messages: AiChatMessage[]): AiChatMessage[] {
  const last = messages[messages.length - 1];
  if (!last || last.role !== "assistant" || !last.errorMessage) {
    return messages;
  }
  const prev = messages[messages.length - 2];
  if (prev && prev.role === "user") {
    return messages.slice(0, -2);
  }
  return messages.slice(0, -1);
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
    case AI_STREAM_EVENTS.TOOL_STARTED:
      return { ...state, activeToolName: event.toolName };
    case AI_STREAM_EVENTS.TEXT_DELTA:
      return {
        ...state,
        activeToolName: null,
        messages: patchActiveAssistant(state, (m) => ({
          ...m,
          content: m.content + event.delta,
        })),
      };
    case AI_STREAM_EVENTS.TEXT_REPLACED:
      return {
        ...state,
        activeToolName: null,
        messages: patchActiveAssistant(state, (m) => ({
          ...m,
          content: event.text,
        })),
      };
    case AI_STREAM_EVENTS.TOOL_FINISHED: {
      const card = parseToolUiCard(event.toolName, event.output);
      if (!card) return { ...state, activeToolName: null };
      return {
        ...state,
        activeToolName: null,
        messages: patchActiveAssistant(state, (m) => ({
          ...m,
          productCards: card.productCards
            ? dedupeProductCards(m.productCards, card.productCards)
            : m.productCards,
          checkoutDraft: card.checkoutDraft ?? m.checkoutDraft,
          supportTicket: card.supportTicket ?? m.supportTicket,
        })),
      };
    }
    case AI_STREAM_EVENTS.APPROVAL_REQUESTED: {
      const approval = parseApprovalRequest(event.rawPayload, state.sessionId);
      if (!approval) return state;
      return {
        ...state,
        activeToolName: null,
        messages: patchActiveAssistant(state, (m) => ({
          ...m,
          approval,
        })),
      };
    }
    case AI_STREAM_EVENTS.STREAM_ERROR:
      return {
        ...state,
        activeToolName: null,
        lastFailedPrompt: state.activeTurnPrompt,
        lastFailedImages: state.activeTurnImages,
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
        activeTurnPrompt: null,
        activeTurnImages: [],
        activeToolName: null,
        lastFailedPrompt: null,
        lastFailedImages: [],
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
    case "SYNC_GREETING": {
      if (state.messages.length === 0) return state;
      const [first, ...rest] = state.messages;
      if (first.role !== "assistant" || first.content === action.greeting) {
        return state;
      }
      return {
        ...state,
        messages: [{ ...first, content: action.greeting }, ...rest],
      };
    }
    case "HYDRATE_HISTORY": {
      const hasMessages = action.messages.length > 0;
      const welcome = state.messages[0]
        ? { ...state.messages[0], showStarters: !hasMessages }
        : null;
      return {
        ...state,
        phase: "idle",
        activeMessageId: null,
        activeTurnLocalId: null,
        activeTurnPrompt: null,
        activeTurnImages: [],
        activeToolName: null,
        reconnectNotice: null,
        sessionId: action.sessionId,
        lastFailedPrompt: null,
        lastFailedImages: [],
        messages: hasMessages
          ? welcome
            ? [welcome, ...action.messages]
            : action.messages
          : welcome
            ? [welcome]
            : [],
      };
    }
    case "START_TURN": {
      const images = action.images?.length ? action.images : undefined;
      return {
        ...state,
        phase: "streaming",
        activeMessageId: null,
        activeTurnLocalId: action.assistantMsgId,
        activeTurnPrompt: action.prompt,
        activeTurnImages: images ?? [],
        activeToolName: null,
        lastFailedPrompt: null,
        lastFailedImages: [],
        reconnectNotice: null,
        messages: [
          ...state.messages.map((m) =>
            m.showStarters ? { ...m, showStarters: false } : m,
          ),
          {
            id: action.userMsgId,
            role: "user",
            content: action.prompt,
            ...(images ? { images } : {}),
          },
          { id: action.assistantMsgId, role: "assistant", content: "" },
        ],
      };
    }
    case "RETRY_TURN": {
      const cleaned = dropTrailingFailedTurn(state.messages);
      const images = action.images?.length ? action.images : undefined;
      return {
        ...state,
        phase: "streaming",
        activeMessageId: null,
        activeTurnLocalId: action.assistantMsgId,
        activeTurnPrompt: action.prompt,
        activeTurnImages: images ?? [],
        activeToolName: null,
        lastFailedPrompt: null,
        lastFailedImages: [],
        reconnectNotice: null,
        messages: [
          ...cleaned.map((m) =>
            m.showStarters ? { ...m, showStarters: false } : m,
          ),
          {
            id: action.userMsgId,
            role: "user",
            content: action.prompt,
            ...(images ? { images } : {}),
          },
          { id: action.assistantMsgId, role: "assistant", content: "" },
        ],
      };
    }
    case "APPROVAL_SUBMITTING":
      return {
        ...state,
        phase: "streaming",
        activeTurnLocalId: action.assistantLocalId,
        activeToolName: null,
        reconnectNotice: null,
        messages: state.messages.map((m) =>
          m.id === action.assistantLocalId && m.approval
            ? {
                ...m,
                errorMessage: undefined,
                approval: { ...m.approval, status: "submitting" },
              }
            : m,
        ),
      };
    case "APPROVAL_SETTLED":
      return {
        ...state,
        messages: state.messages.map((m) =>
          m.id === action.assistantLocalId && m.approval
            ? {
                ...m,
                approval: { ...m.approval, status: action.status },
              }
            : m,
        ),
      };
    case "SESSION_BOUND":
      return { ...state, sessionId: action.sessionId };
    case "STREAM_EVENT":
      return reduceStreamEvent(state, action.event);
    case "RECONNECT_STARTED":
      return { ...state, phase: "reconnecting", activeToolName: null };
    case "RECONNECT_SUCCEEDED":
      return { ...state, reconnectNotice: AI_UI_COPY.RECONNECT_RECOVERED };
    case "TURN_FAILED":
      return {
        ...state,
        activeToolName: null,
        lastFailedPrompt: state.activeTurnPrompt,
        lastFailedImages: state.activeTurnImages,
        messages: patchActiveAssistant(state, (m) => ({
          ...m,
          errorMessage: action.errorMessage,
        })),
      };
    case "TURN_FINISHED":
      return { ...state, phase: "idle", activeToolName: null };
    case "APPEND_SUPPORT_TICKET":
      return {
        ...state,
        messages: [
          ...state.messages.map((m) =>
            m.showStarters ? { ...m, showStarters: false } : m,
          ),
          {
            id: `ticket-${Date.now()}`,
            role: "assistant",
            content:
              "Mình đã chuyển yêu cầu của bạn kèm tóm tắt cuộc trò chuyện đến đội ngũ CSKH.",
            supportTicket: action.ticket,
          },
        ],
      };
  }
}
