import { describe, expect, it } from "vitest";
import { parseApprovalRequest } from "./parse-approval-request.ts";

describe("parseApprovalRequest", () => {
  it("extracts checkpoint messageId, tool, friendlySummary, and preview from data-approval chunk", () => {
    const result = parseApprovalRequest(
      {
        type: "data-approval",
        data: {
          messageId: "ckpt-uuid-1",
          tool: "cancel_my_order",
          friendlySummary: "Hủy đơn hàng #ORD-123 với lý do đổi ý",
          preview: "orderId: ord-123\nreason: Đổi ý",
        },
      },
      "sess-1",
    );

    expect(result).toEqual({
      sessionId: "sess-1",
      messageId: "ckpt-uuid-1",
      toolName: "cancel_my_order",
      summary: "Hủy đơn hàng #ORD-123 với lý do đổi ý",
      preview: "orderId: ord-123\nreason: Đổi ý",
      status: "pending",
    });
  });

  it("falls back to summary or default Vietnamese prompt when friendlySummary is omitted", () => {
    const withSummary = parseApprovalRequest(
      {
        data: {
          sessionId: "sess-override",
          messageId: "ckpt-2",
          tool: "cancel_my_order",
          summary: "Hủy đơn #99",
          preview: "orderId: ord-99",
        },
      },
      "sess-fallback",
    );
    expect(withSummary?.sessionId).toBe("sess-override");
    expect(withSummary?.summary).toBe("Hủy đơn #99");
    expect(withSummary?.preview).toBe("orderId: ord-99");

    const withoutSummary = parseApprovalRequest(
      {
        data: {
          messageId: "ckpt-3",
          tool: "cancel_my_order",
        },
      },
      "sess-1",
    );
    expect(withoutSummary?.summary).toBe(
      "Hành động này cần bạn xác nhận trước khi thực thi.",
    );
    expect(withoutSummary?.preview).toBeUndefined();
  });

  it("returns null when sessionId, messageId, or tool is missing or blank", () => {
    expect(
      parseApprovalRequest({ data: { messageId: "  ", tool: "a" } }, "sess-1"),
    ).toBeNull();
    expect(
      parseApprovalRequest({ data: { messageId: "id", tool: "" } }, "sess-1"),
    ).toBeNull();
    expect(
      parseApprovalRequest({ data: { messageId: "id", tool: "a" } }, null),
    ).toBeNull();
  });

  it("extracts tool.name and formats object preview from real Agents pendingTool object payload", () => {
    const result = parseApprovalRequest(
      {
        type: "data-approval",
        data: {
          messageId: "ckpt-obj-1",
          tool: {
            provider: "ecom_customer",
            name: "cancel_my_order",
            args: { orderId: "ord-88" },
          },
          preview: { orderId: "ord-88", status: "PENDING" },
          friendlySummary: "Hủy đơn hàng #ord-88",
        },
      },
      "sess-obj",
    );

    expect(result).toEqual({
      sessionId: "sess-obj",
      messageId: "ckpt-obj-1",
      toolName: "cancel_my_order",
      summary: "Hủy đơn hàng #ord-88",
      preview: '{\n  "orderId": "ord-88",\n  "status": "PENDING"\n}',
      status: "pending",
    });
  });
});
