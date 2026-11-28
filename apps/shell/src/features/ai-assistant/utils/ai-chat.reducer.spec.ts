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
});
