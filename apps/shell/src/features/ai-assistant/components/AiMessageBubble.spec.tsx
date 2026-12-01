import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { AiMessageBubble } from "./AiMessageBubble.tsx";

describe("AiMessageBubble", () => {
  it("renders compact retry icon button with hover tooltip on error messages", async () => {
    const onRetryReset = vi.fn();

    render(
      <MemoryRouter>
        <AiMessageBubble
          message={{
            id: "err-1",
            role: "assistant",
            content: "",
            errorMessage: "Hệ thống đang bận, hãy thử lại sau.",
          }}
          isSignedIn={false}
          isLast
          isStreaming={false}
          onSelectStarter={vi.fn()}
          onRetryReset={onRetryReset}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Chưa gửi được tin nhắn")).toBeInTheDocument();
    expect(screen.queryByText("Bắt đầu lại")).not.toBeInTheDocument();

    const retryButton = screen.getByRole("button", { name: "Thử lại" });
    expect(retryButton.className).toContain("size-8");
    expect(retryButton.className).toContain("rounded-full");
    expect(retryButton.querySelector("svg")).toBeInTheDocument();

    await userEvent.hover(retryButton);
    await waitFor(() => {
      expect(screen.getByRole("tooltip")).toHaveTextContent("Thử lại");
    });

    await userEvent.click(retryButton);
    expect(onRetryReset).toHaveBeenCalledTimes(1);
  });

  it("renders markdown tables, product thumbnail, and triggers onNavigate when clicking card CTAs", async () => {
    const onNavigate = vi.fn();

    render(
      <MemoryRouter>
        <AiMessageBubble
          message={{
            id: "a-2",
            role: "assistant",
            content: "| Tên | Giá |\n| --- | --- |\n| Áo Polo | 199.000đ |",
            productCards: [
              {
                id: "p-1",
                slug: "ao-polo",
                name: "Áo Polo",
                categoryName: "Áo",
                thumbnailUrl: "https://cdn.example.com/polo.jpg",
                minPrice: 199000,
                discountPercent: 0,
                inStock: true,
              },
            ],
            checkoutDraft: {
              items: [
                {
                  skuId: "sku-1",
                  productName: "Áo Polo",
                  skuAttributes: "Đen / M",
                  quantity: 1,
                  unitPrice: 199000,
                  lineTotal: 199000,
                },
              ],
              subtotal: 199000,
              discountAmount: 0,
              estimatedTotal: 199000,
              warnings: [],
            },
          }}
          isSignedIn
          isLast={false}
          isStreaming={false}
          onSelectStarter={vi.fn()}
          onRetryReset={vi.fn()}
          onNavigate={onNavigate}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole("table")).toBeInTheDocument();
    const productImg = screen.getByRole("img", { name: "Áo Polo" });
    expect(productImg).toHaveAttribute(
      "src",
      "https://cdn.example.com/polo.jpg",
    );

    await userEvent.click(screen.getByRole("link", { name: "Xem chi tiết" }));
    await userEvent.click(
      screen.getByRole("link", { name: "Đi tới trang Thanh toán →" }),
    );
    expect(onNavigate).toHaveBeenCalledTimes(2);
  });

  it("renders user attached image thumbnails and HITL approval card actions", async () => {
    const onDecision = vi.fn();
    const approval = {
      sessionId: "sess-1",
      messageId: "ckpt-1",
      toolName: "cancel_my_order",
      summary: "Hủy đơn hàng #ORD-77",
      preview: "orderId: ord-77",
      status: "pending" as const,
    };

    const { rerender } = render(
      <MemoryRouter>
        <AiMessageBubble
          message={{
            id: "u-img",
            role: "user",
            content: "Tìm mẫu giống ảnh này",
            images: ["https://cdn.example.com/item.webp"],
          }}
          isSignedIn
          isLast={false}
          isStreaming={false}
          onSelectStarter={vi.fn()}
          onRetryReset={vi.fn()}
        />
      </MemoryRouter>,
    );

    const attachedImg = screen.getByRole("img", { name: "Ảnh đính kèm" });
    expect(attachedImg).toHaveAttribute(
      "src",
      "https://cdn.example.com/item.webp",
    );

    rerender(
      <MemoryRouter>
        <AiMessageBubble
          message={{
            id: "a-hitl",
            role: "assistant",
            content: "Bạn xác nhận hủy đơn nhé?",
            approval,
          }}
          isSignedIn
          isLast
          isStreaming={false}
          onSelectStarter={vi.fn()}
          onRetryReset={vi.fn()}
          onApprovalDecision={onDecision}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Xác nhận hủy đơn hàng")).toBeInTheDocument();
    expect(screen.getByText("Chờ xác nhận")).toBeInTheDocument();
    expect(screen.getByText("Hủy đơn hàng #ORD-77")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
    expect(onDecision).toHaveBeenCalledWith("a-hitl", approval, "approve");

    await userEvent.click(screen.getByRole("button", { name: "Từ chối" }));
    expect(onDecision).toHaveBeenCalledWith("a-hitl", approval, "reject");
  });
});
