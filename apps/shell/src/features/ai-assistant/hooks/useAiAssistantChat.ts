import { useCallback, useEffect, useReducer, useRef } from "react";
import { useAuth } from "@/features/auth";
import { aiAssistantService } from "@/services/ai-assistant.service.ts";
import { AI_UI_COPY } from "../constants/ai-assistant.constants.ts";
import {
  aiChatReducer,
  createInitialChatState,
} from "../utils/ai-chat.reducer.ts";
import { executeChatTurn } from "../utils/execute-chat-turn.ts";

export function useAiAssistantChat() {
  const { status, user } = useAuth();
  const isSignedIn = status === "signedIn";

  const [state, dispatch] = useReducer(aiChatReducer, undefined, () =>
    createInitialChatState(isSignedIn, user?.displayName),
  );

  const abortRef = useRef<AbortController | null>(null);
  const prevSignedInRef = useRef(isSignedIn);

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

  const resetChat = useCallback(() => {
    notifyStopBackend(state.sessionId, state.activeMessageId);
    abortRef.current?.abort();
    abortRef.current = null;
    const greeting = isSignedIn
      ? AI_UI_COPY.CUSTOMER_GREETING(user?.displayName)
      : AI_UI_COPY.GUEST_GREETING;
    dispatch({ type: "RESET", greeting });
  }, [
    isSignedIn,
    notifyStopBackend,
    state.activeMessageId,
    state.sessionId,
    user?.displayName,
  ]);

  useEffect(() => {
    if (status === "checking" || prevSignedInRef.current === isSignedIn) return;
    prevSignedInRef.current = isSignedIn;
    resetChat();
  }, [status, isSignedIn, resetChat]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const sendMessage = useCallback(
    async (rawPrompt: string) => {
      const prompt = rawPrompt.trim();
      if (!prompt || state.phase !== "idle") return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const stamp = Date.now();
      dispatch({
        type: "START_TURN",
        prompt,
        userMsgId: `user-${stamp}`,
        assistantMsgId: `ai-${stamp}`,
      });

      await executeChatTurn({
        prompt,
        sessionId: state.sessionId,
        isSignedIn,
        signal: controller.signal,
        dispatch,
      });

      if (abortRef.current === controller) {
        dispatch({ type: "TURN_FINISHED" });
      }
    },
    [isSignedIn, state.phase, state.sessionId],
  );

  const stopGenerating = useCallback(() => {
    const { sessionId, activeMessageId } = state;
    abortRef.current?.abort();
    abortRef.current = null;
    dispatch({ type: "TURN_FINISHED" });
    notifyStopBackend(sessionId, activeMessageId);
  }, [notifyStopBackend, state]);

  return {
    isSignedIn,
    messages: state.messages,
    isStreaming: state.phase !== "idle",
    isReconnecting: state.phase === "reconnecting",
    reconnectNotice: state.reconnectNotice,
    sendMessage,
    stopGenerating,
    resetChat,
  };
}
