import { describe, expect, it } from "vitest";
import {
  AI_STREAM_EVENTS,
  AI_TOOL_NAMES,
  AI_UI_COPY,
  AI_UPSTREAM_ERROR_PREFIX,
  AI_UPSTREAM_EVENTS,
} from "../constants/ai-assistant.constants.ts";
import type { AiStreamEvent } from "../types/ai-chat.types.ts";
import {
  createUpstreamChunkMapper,
  mapDataReplyEvent,
  normalizeToolName,
} from "./map-upstream-chunk.ts";

describe("map-upstream-chunk utils", () => {
  describe("normalizeToolName", () => {
    it("returns null for non-string or blank values", () => {
      expect(normalizeToolName(null)).toBeNull();
      expect(normalizeToolName(undefined)).toBeNull();
      expect(normalizeToolName(123)).toBeNull();
      expect(normalizeToolName("   ")).toBeNull();
    });

    it("strips provider prefix and trims whitespace", () => {
      expect(
        normalizeToolName(`ecom_customer:${AI_TOOL_NAMES.SEARCH_PRODUCTS}`),
      ).toBe(AI_TOOL_NAMES.SEARCH_PRODUCTS);
      expect(normalizeToolName("  ns:sub:get_cart  ")).toBe("get_cart");
      expect(normalizeToolName("  get_cart  ")).toBe("get_cart");
    });
  });

  describe("mapDataReplyEvent", () => {
    it("maps valid text to TEXT_REPLACED and ignores empty/missing data", () => {
      expect(
        mapDataReplyEvent({
          type: AI_UPSTREAM_EVENTS.DATA_REPLY,
          data: { messageId: "m-1", text: "Mình tìm thấy 3 sản phẩm." },
        }),
      ).toEqual({
        type: AI_STREAM_EVENTS.TEXT_REPLACED,
        text: "Mình tìm thấy 3 sản phẩm.",
      });

      expect(
        mapDataReplyEvent({
          type: AI_UPSTREAM_EVENTS.DATA_REPLY,
          data: { text: "   " },
        }),
      ).toBeNull();

      expect(
        mapDataReplyEvent({ type: AI_UPSTREAM_EVENTS.DATA_REPLY }),
      ).toBeNull();
    });

    it("maps upstream error prefix to STREAM_ERROR using default or custom copy", () => {
      const errorRecord = {
        type: AI_UPSTREAM_EVENTS.DATA_REPLY,
        data: {
          text: `${AI_UPSTREAM_ERROR_PREFIX}: OpenAI 429 insufficient credits`,
        },
      };

      expect(mapDataReplyEvent(errorRecord)).toEqual({
        type: AI_STREAM_EVENTS.STREAM_ERROR,
        message: AI_UI_COPY.DEFAULT_ERROR,
      });

      expect(mapDataReplyEvent(errorRecord, "Lỗi tùy chỉnh")).toEqual({
        type: AI_STREAM_EVENTS.STREAM_ERROR,
        message: "Lỗi tùy chỉnh",
      });
    });
  });

  describe("createUpstreamChunkMapper", () => {
    it("maps start, text-delta, data-approval, and error events while ignoring invalid chunks", () => {
      const events: AiStreamEvent[] = [];
      const handleChunk = createUpstreamChunkMapper((e) => events.push(e));

      handleChunk(null);
      handleChunk("not-an-object");
      handleChunk({ type: "unknown-event" });
      handleChunk({ type: AI_UPSTREAM_EVENTS.START, messageId: "msg-1" });
      handleChunk({ type: AI_UPSTREAM_EVENTS.TEXT_DELTA, delta: "Xin chào" });

      const approvalChunk = {
        type: AI_UPSTREAM_EVENTS.DATA_APPROVAL,
        data: {
          messageId: "ckpt-1",
          tool: AI_TOOL_NAMES.CANCEL_MY_ORDER,
          friendlySummary: "Hủy đơn hàng #ORD-1",
        },
      };
      handleChunk(approvalChunk);
      handleChunk({
        type: AI_UPSTREAM_EVENTS.ERROR,
        errorText: "Stream aborted",
      });

      expect(events).toEqual([
        { type: AI_STREAM_EVENTS.MESSAGE_STARTED, messageId: "msg-1" },
        { type: AI_STREAM_EVENTS.TEXT_DELTA, delta: "Xin chào" },
        {
          type: AI_STREAM_EVENTS.APPROVAL_REQUESTED,
          rawPayload: approvalChunk,
        },
        { type: AI_STREAM_EVENTS.STREAM_ERROR, message: "Stream aborted" },
      ]);
    });

    it("resolves toolName on tool-output-available via toolCallId and strips provider prefix", () => {
      const events: AiStreamEvent[] = [];
      const handleChunk = createUpstreamChunkMapper((e) => events.push(e));

      handleChunk({
        type: AI_UPSTREAM_EVENTS.TOOL_INPUT,
        toolCallId: "tc-1",
        toolName: `ecom_customer:${AI_TOOL_NAMES.SEARCH_PRODUCTS}`,
      });
      handleChunk({
        type: AI_UPSTREAM_EVENTS.TOOL_OUTPUT,
        toolCallId: "tc-1",
        output: { items: [{ id: "p-1" }] },
      });
      handleChunk({
        type: AI_UPSTREAM_EVENTS.TOOL_OUTPUT,
        toolName: AI_TOOL_NAMES.ADD_TO_CART,
        output: { ok: true },
      });

      expect(events).toEqual([
        {
          type: AI_STREAM_EVENTS.TOOL_STARTED,
          toolName: AI_TOOL_NAMES.SEARCH_PRODUCTS,
        },
        {
          type: AI_STREAM_EVENTS.TOOL_FINISHED,
          toolName: AI_TOOL_NAMES.SEARCH_PRODUCTS,
          output: { items: [{ id: "p-1" }] },
        },
        {
          type: AI_STREAM_EVENTS.TOOL_FINISHED,
          toolName: AI_TOOL_NAMES.ADD_TO_CART,
          output: { ok: true },
        },
      ]);
    });
  });
});
