import { describe, expect, it } from "vitest";
import {
  AI_CHECKOUT_DRAFT_TYPE,
  AI_STREAM_EVENTS,
  AI_TOOL_NAMES,
} from "../constants/ai-assistant.constants.ts";
import { aiChatReducer, createInitialChatState } from "./ai-chat.reducer.ts";

describe("aiChatReducer", () => {
  it("shows starter options initially and hides them when first turn starts", () => {
    const initial = createInitialChatState(false);
    expect(initial.messages[0].showStarters).toBe(true);

    const started = aiChatReducer(initial, {
      type: "START_TURN",
      prompt: "Tìm áo đen",
      userMsgId: "u-1",
      assistantMsgId: "a-1",
    });
    expect(started.phase).toBe("streaming");
    expect(started.messages[0].showStarters).toBe(false);
    expect(started.messages).toHaveLength(3);
  });

  it("accumulates deltas and attaches checkout draft onto active assistant message", () => {
    let state = aiChatReducer(createInitialChatState(true, "Minh Anh"), {
      type: "START_TURN",
      prompt: "Tính đơn",
      userMsgId: "u-1",
      assistantMsgId: "a-1",
    });

    state = aiChatReducer(state, {
      type: "STREAM_EVENT",
      event: { type: AI_STREAM_EVENTS.TEXT_DELTA, delta: "Đơn của bạn:" },
    });
    state = aiChatReducer(state, {
      type: "STREAM_EVENT",
      event: {
        type: AI_STREAM_EVENTS.TOOL_FINISHED,
        toolName: AI_TOOL_NAMES.PREPARE_CHECKOUT_DRAFT,
        output: {
          type: AI_CHECKOUT_DRAFT_TYPE,
          items: [],
          subtotal: 300000,
          discountAmount: 0,
          estimatedTotal: 300000,
          warnings: [],
        },
      },
    });
    state = aiChatReducer(state, { type: "TURN_FINISHED" });

    const assistant = state.messages[2];
    expect(state.phase).toBe("idle");
    expect(assistant.content).toBe("Đơn của bạn:");
    expect(assistant.checkoutDraft?.estimatedTotal).toBe(300000);
  });

  it("handles standalone and post-delta TEXT_REPLACED without duplicating text", () => {
    let state = aiChatReducer(createInitialChatState(false), {
      type: "START_TURN",
      prompt: "Chào",
      userMsgId: "u-1",
      assistantMsgId: "a-1",
    });

    state = aiChatReducer(state, {
      type: "STREAM_EVENT",
      event: {
        type: AI_STREAM_EVENTS.TEXT_REPLACED,
        text: "Xin chào từ Agents/core!",
      },
    });
    expect(state.messages[2].content).toBe("Xin chào từ Agents/core!");

    state = aiChatReducer(state, {
      type: "STREAM_EVENT",
      event: { type: AI_STREAM_EVENTS.TEXT_DELTA, delta: " Thêm" },
    });
    state = aiChatReducer(state, {
      type: "STREAM_EVENT",
      event: {
        type: AI_STREAM_EVENTS.TEXT_REPLACED,
        text: "Bản chốt hoàn chỉnh.",
      },
    });
    expect(state.messages[2].content).toBe("Bản chốt hoàn chỉnh.");
  });

  it("tracks activeToolName, deduplicates productCards by id, and retries failed turn without clearing history", () => {
    let state = aiChatReducer(createInitialChatState(true, "Minh Anh"), {
      type: "START_TURN",
      prompt: "Tìm áo",
      userMsgId: "u-1",
      assistantMsgId: "a-1",
    });

    state = aiChatReducer(state, {
      type: "STREAM_EVENT",
      event: {
        type: AI_STREAM_EVENTS.TOOL_STARTED,
        toolName: AI_TOOL_NAMES.SEARCH_PRODUCTS,
      },
    });
    expect(state.activeToolName).toBe(AI_TOOL_NAMES.SEARCH_PRODUCTS);

    const cardPayload = {
      items: [
        {
          id: "p-1",
          slug: "ao-1",
          name: "Áo 1",
          minPrice: 150000,
          inStock: true,
        },
      ],
    };
    state = aiChatReducer(state, {
      type: "STREAM_EVENT",
      event: {
        type: AI_STREAM_EVENTS.TOOL_FINISHED,
        toolName: AI_TOOL_NAMES.SEARCH_PRODUCTS,
        output: cardPayload,
      },
    });
    state = aiChatReducer(state, {
      type: "STREAM_EVENT",
      event: {
        type: AI_STREAM_EVENTS.TOOL_FINISHED,
        toolName: AI_TOOL_NAMES.SEARCH_PRODUCTS,
        output: cardPayload,
      },
    });
    expect(state.activeToolName).toBeNull();
    expect(state.messages[2].productCards).toHaveLength(1);

    state = aiChatReducer(state, { type: "TURN_FINISHED" });
    state = aiChatReducer(state, {
      type: "START_TURN",
      prompt: "Áp mã giảm giá",
      userMsgId: "u-2",
      assistantMsgId: "a-2",
    });
    state = aiChatReducer(state, {
      type: "TURN_FAILED",
      errorMessage: "Mạng chập chờn",
    });
    expect(state.lastFailedPrompt).toBe("Áp mã giảm giá");
    expect(state.messages).toHaveLength(5);

    state = aiChatReducer(state, {
      type: "RETRY_TURN",
      prompt: "Áp mã giảm giá",
      userMsgId: "u-3",
      assistantMsgId: "a-3",
    });
    // Keeps prior turn (welcome + u-1 + a-1) and replaces only the failed turn
    expect(state.messages).toHaveLength(5);
    expect(state.messages[2].id).toBe("a-1");
    expect(state.messages[3]).toEqual({
      id: "u-3",
      role: "user",
      content: "Áp mã giảm giá",
    });
    expect(state.messages[4].errorMessage).toBeUndefined();
  });

  it("hydrates history messages and hides starters", () => {
    const hydrated = aiChatReducer(createInitialChatState(true, "Minh Anh"), {
      type: "HYDRATE_HISTORY",
      sessionId: "sess-restored",
      messages: [
        { id: "h-1", role: "user", content: "Đơn gần nhất" },
        { id: "h-2", role: "assistant", content: "Đơn #123 đang giao." },
      ],
    });
    expect(hydrated.sessionId).toBe("sess-restored");
    expect(hydrated.messages).toHaveLength(3);
    expect(hydrated.messages[0].showStarters).toBe(false);
    expect(hydrated.messages[2].content).toBe("Đơn #123 đang giao.");
  });

  it("handles HITL approval lifecycle and preserves attached images across retry", () => {
    let state = aiChatReducer(createInitialChatState(true, "Minh Anh"), {
      type: "START_TURN",
      prompt: "Hủy đơn giúp mình",
      images: ["https://cdn.example.com/receipt.webp"],
      userMsgId: "u-1",
      assistantMsgId: "a-1",
    });
    expect(state.messages[1].images).toEqual([
      "https://cdn.example.com/receipt.webp",
    ]);

    state = aiChatReducer(state, {
      type: "SESSION_BOUND",
      sessionId: "sess-1",
    });

    state = aiChatReducer(state, {
      type: "STREAM_EVENT",
      event: {
        type: AI_STREAM_EVENTS.APPROVAL_REQUESTED,
        rawPayload: {
          type: "data-approval",
          data: {
            messageId: "ckpt-1",
            tool: AI_TOOL_NAMES.CANCEL_MY_ORDER,
            friendlySummary: "Hủy đơn hàng #ORD-1",
          },
        },
      },
    });
    expect(state.messages[2].approval?.status).toBe("pending");
    expect(state.messages[2].approval?.messageId).toBe("ckpt-1");

    state = aiChatReducer(state, {
      type: "APPROVAL_SUBMITTING",
      assistantLocalId: "a-1",
      decision: "approve",
    });
    expect(state.phase).toBe("streaming");
    expect(state.activeTurnLocalId).toBe("a-1");
    expect(state.messages[2].approval?.status).toBe("submitting");

    state = aiChatReducer(state, {
      type: "APPROVAL_SETTLED",
      assistantLocalId: "a-1",
      status: "approved",
    });
    expect(state.messages[2].approval?.status).toBe("approved");

    state = aiChatReducer(state, {
      type: "TURN_FAILED",
      errorMessage: "Lỗi mạng",
    });
    expect(state.lastFailedImages).toEqual([
      "https://cdn.example.com/receipt.webp",
    ]);
  });
});
