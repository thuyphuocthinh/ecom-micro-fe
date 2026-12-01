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
});
