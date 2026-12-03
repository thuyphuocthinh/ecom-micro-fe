import { describe, expect, it } from "vitest";
import { parseHistoryMessages } from "./parse-history.ts";

describe("parseHistoryMessages", () => {
  it("extracts Agents HistoryResponseDto turns including nested envelope and image attachments", () => {
    const messages = parseHistoryMessages({
      statusCode: 200,
      data: {
        turns: [
          {
            id: "t-1",
            role: "user",
            text: "Tìm giúp mình áo giống ảnh này",
            attachments: [
              { type: "image", url: "https://cdn.example.com/a.webp" },
            ],
          },
          {
            id: "t-2",
            role: "model",
            text: "Mình tìm thấy 2 mẫu áo phù hợp.",
          },
          {
            id: "t-3",
            role: "ASSISTANT",
            text: "Bạn muốn chọn size nào?",
          },
        ],
      },
    });

    expect(messages).toEqual([
      {
        id: "t-1",
        role: "user",
        content: "Tìm giúp mình áo giống ảnh này",
        images: ["https://cdn.example.com/a.webp"],
      },
      {
        id: "t-2",
        role: "assistant",
        content: "Mình tìm thấy 2 mẫu áo phù hợp.",
      },
      {
        id: "t-3",
        role: "assistant",
        content: "Bạn muốn chọn size nào?",
      },
    ]);
  });

  it("hydrates UI supportTicket card and pendingApproval from history metadata and root payload", () => {
    const messages = parseHistoryMessages(
      {
        pendingApproval: {
          messageId: "t-2",
          toolName: "cancel_my_order",
          summary: "Xác nhận hủy đơn #ORD-99",
        },
        turns: [
          {
            id: "t-2",
            role: "assistant",
            text: "Mình đã tạo phiếu hỗ trợ và chờ bạn xác nhận hủy đơn.",
            metadata: {
              toolCalls: [
                {
                  tool: "create_support_ticket",
                  result: {
                    type: "support_ticket_created",
                    ticketId: "tkt_1",
                    ticketCode: "TK-001",
                    subject: "Hỗ trợ đơn hàng",
                    category: "ORDER_ISSUE",
                    status: "OPEN",
                  },
                },
              ],
            },
          },
        ],
      },
      "sess-99",
    );

    expect(messages).toHaveLength(1);
    expect(messages[0].supportTicket).toEqual({
      ticketId: "tkt_1",
      ticketCode: "TK-001",
      subject: "Hỗ trợ đơn hàng",
      category: "ORDER_ISSUE",
      status: "OPEN",
    });
    expect(messages[0].approval).toMatchObject({
      sessionId: "sess-99",
      messageId: "t-2",
      toolName: "cancel_my_order",
      status: "pending",
    });
  });
});
