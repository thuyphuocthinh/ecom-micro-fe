import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { useAuth } from "@/features/auth";
import {
  AI_HISTORY_LIMIT,
  AI_SESSION_STORAGE_PREFIX,
  AI_UI_COPY,
} from "../constants/ai-assistant.constants.ts";
import { aiAssistantService } from "../services/ai-assistant.service.ts";
import {
  aiChatReducer,
  createInitialChatState,
} from "../utils/ai-chat.reducer.ts";
import {
  executeApprovalDecision,
  executeChatTurn,
} from "../utils/execute-chat-turn.ts";
import type {
  AiChatMessage,
  AiPendingApproval,
  AiSupportTicketCardData,
} from "../types/ai-chat.types.ts";

const inFlightHistoryRequests = new Map<string, Promise<AiChatMessage[]>>();

function fetchHistoryDeduped(sessionId: string): Promise<AiChatMessage[]> {
  const existing = inFlightHistoryRequests.get(sessionId);
  if (existing) return existing;

  const promise = aiAssistantService
    .getHistory({
      sessionId,
      limit: AI_HISTORY_LIMIT,
    })
    .finally(() => {
      inFlightHistoryRequests.delete(sessionId);
    });
  inFlightHistoryRequests.set(sessionId, promise);
  return promise;
}

function buildSessionStorageKey(userId: string): string {
  return `${AI_SESSION_STORAGE_PREFIX}${userId}`;
}

function readStoredSessionId(userId: string): string | null {
  try {
    return typeof sessionStorage !== "undefined"
      ? sessionStorage.getItem(buildSessionStorageKey(userId))
      : null;
  } catch {
    return null;
  }
}

function writeStoredSessionId(userId: string, sessionId: string | null): void {
  try {
    if (typeof sessionStorage === "undefined") return;
    const key = buildSessionStorageKey(userId);
    if (sessionId) sessionStorage.setItem(key, sessionId);
    else sessionStorage.removeItem(key);
  } catch {
    // Ignore storage quota/blocked errors
  }
}

export function useAiAssistantChat() {
  const { status, user } = useAuth();
  const isSignedIn = status === "signedIn";
  const userId = isSignedIn ? (user?.id ?? null) : null;

  const [state, dispatch] = useReducer(aiChatReducer, undefined, () =>
    createInitialChatState(isSignedIn, user?.displayName),
  );

  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const historyLoadSeqRef = useRef(0);
  const hasResolvedAuthRef = useRef(status !== "checking");
  const prevSignedInRef = useRef(isSignedIn);
  const prevUserIdRef = useRef<string | null>(userId);

  const notifyStopBackend = useCallback(
    (sessionId: string | null, messageId: string | null) => {
      if (!sessionId || !messageId) return;
      void aiAssistantService
        .stopTurn({
          sessionId,
          messageId,
          isAuthenticated: isSignedIn,
        })
        .catch(() => {});
    },
    [isSignedIn],
  );

  const cancelActiveStream = useCallback(() => {
    notifyStopBackend(state.sessionId, state.activeMessageId);
    abortRef.current?.abort();
    abortRef.current = null;
  }, [notifyStopBackend, state.activeMessageId, state.sessionId]);

  const resetChat = useCallback(() => {
    historyLoadSeqRef.current += 1;
    setIsLoadingHistory(false);
    cancelActiveStream();
    if (userId) {
      writeStoredSessionId(userId, null);
    }
    const greeting = isSignedIn
      ? AI_UI_COPY.CUSTOMER_GREETING(user?.displayName)
      : AI_UI_COPY.GUEST_GREETING;
    dispatch({ type: "RESET", greeting });
  }, [cancelActiveStream, isSignedIn, user?.displayName, userId]);

  const selectSession = useCallback(
    async (targetSessionId: string): Promise<boolean> => {
      if (!userId || !targetSessionId) return false;
      if (targetSessionId === state.sessionId && state.phase === "idle") {
        return true;
      }

      cancelActiveStream();

      const seq = ++historyLoadSeqRef.current;
      setIsLoadingHistory(true);
      try {
        const historyMessages = await fetchHistoryDeduped(targetSessionId);
        if (historyLoadSeqRef.current !== seq) return false;
        writeStoredSessionId(userId, targetSessionId);
        dispatch({
          type: "HYDRATE_HISTORY",
          sessionId: targetSessionId,
          messages: historyMessages,
        });
        return true;
      } catch {
        return false;
      } finally {
        if (historyLoadSeqRef.current === seq) {
          setIsLoadingHistory(false);
        }
      }
    },
    [cancelActiveStream, state.phase, state.sessionId, userId],
  );

  useEffect(() => {
    if (status === "checking") return;

    // Initial auth resolution after page reload (checking -> signedIn/guest):
    // never wipe sessionStorage or reset history — only sync greeting text.
    if (!hasResolvedAuthRef.current) {
      hasResolvedAuthRef.current = true;
      prevSignedInRef.current = isSignedIn;
      prevUserIdRef.current = userId;
      dispatch({
        type: "SYNC_GREETING",
        greeting: isSignedIn
          ? AI_UI_COPY.CUSTOMER_GREETING(user?.displayName)
          : AI_UI_COPY.GUEST_GREETING,
      });
      return;
    }

    const authChanged =
      prevSignedInRef.current !== isSignedIn ||
      prevUserIdRef.current !== userId;
    if (!authChanged) return;

    const outgoingUserId = prevUserIdRef.current;
    prevSignedInRef.current = isSignedIn;
    prevUserIdRef.current = userId;
    if (outgoingUserId && !isSignedIn) {
      writeStoredSessionId(outgoingUserId, null);
    }
    resetChat();
  }, [status, isSignedIn, userId, user?.displayName, resetChat]);

  // Persist bound sessionId for signed-in customers across reloads
  useEffect(() => {
    if (userId && state.sessionId) {
      writeStoredSessionId(userId, state.sessionId);
    }
  }, [userId, state.sessionId]);

  // Hydrate persisted customer chat history on mount / sign-in
  useEffect(() => {
    if (!userId) return;
    const savedSessionId = readStoredSessionId(userId);
    if (!savedSessionId) return;

    let cancelled = false;
    void fetchHistoryDeduped(savedSessionId)
      .then((historyMessages) => {
        if (cancelled) return;
        dispatch({
          type: "HYDRATE_HISTORY",
          sessionId: savedSessionId,
          messages: historyMessages,
        });
      })
      .catch(() => {
        if (!cancelled) {
          writeStoredSessionId(userId, null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const runTurn = useCallback(
    async (prompt: string, mode: "start" | "retry", images?: string[]) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const stamp = Date.now();
      dispatch({
        type: mode === "retry" ? "RETRY_TURN" : "START_TURN",
        prompt,
        images,
        userMsgId: `user-${stamp}`,
        assistantMsgId: `ai-${stamp}`,
      });

      await executeChatTurn({
        prompt,
        images,
        sessionId: state.sessionId,
        isSignedIn,
        signal: controller.signal,
        dispatch,
      });

      if (abortRef.current === controller) {
        dispatch({ type: "TURN_FINISHED" });
      }
    },
    [isSignedIn, state.sessionId],
  );

  const sendMessage = useCallback(
    async (rawPrompt: string, images?: string[]) => {
      const prompt = rawPrompt.trim();
      if (!prompt || state.phase !== "idle") return;
      await runTurn(prompt, "start", images);
    },
    [runTurn, state.phase],
  );

  const retryLastFailed = useCallback(async () => {
    if (state.phase !== "idle") return;
    if (!state.lastFailedPrompt) {
      resetChat();
      return;
    }
    await runTurn(
      state.lastFailedPrompt,
      "retry",
      state.lastFailedImages.length > 0 ? state.lastFailedImages : undefined,
    );
  }, [
    resetChat,
    runTurn,
    state.lastFailedImages,
    state.lastFailedPrompt,
    state.phase,
  ]);

  const decideApproval = useCallback(
    async (
      assistantLocalId: string,
      approval: AiPendingApproval,
      action: "approve" | "reject",
    ) => {
      if (state.phase !== "idle" || !isSignedIn) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      await executeApprovalDecision({
        assistantLocalId,
        sessionId: approval.sessionId,
        messageId: approval.messageId,
        action,
        signal: controller.signal,
        dispatch,
      });

      if (abortRef.current === controller) {
        dispatch({ type: "TURN_FINISHED" });
      }
    },
    [isSignedIn, state.phase],
  );

  const uploadImage = useCallback(async (file: File): Promise<string> => {
    const uploaded = await aiAssistantService.uploadImage(file);
    return uploaded.url;
  }, []);

  const stopGenerating = useCallback(() => {
    const { sessionId, activeMessageId } = state;
    abortRef.current?.abort();
    abortRef.current = null;
    dispatch({ type: "TURN_FINISHED" });
    notifyStopBackend(sessionId, activeMessageId);
  }, [notifyStopBackend, state]);

  const appendSupportTicket = useCallback((ticket: AiSupportTicketCardData) => {
    dispatch({ type: "APPEND_SUPPORT_TICKET", ticket });
  }, []);

  return {
    isSignedIn,
    sessionId: state.sessionId,
    messages: state.messages,
    isStreaming: state.phase !== "idle",
    isReconnecting: state.phase === "reconnecting",
    isLoadingHistory,
    activeToolName: state.activeToolName,
    reconnectNotice: state.reconnectNotice,
    sendMessage,
    retryLastFailed,
    decideApproval,
    uploadImage,
    appendSupportTicket,
    stopGenerating,
    selectSession,
    resetChat,
  };
}
