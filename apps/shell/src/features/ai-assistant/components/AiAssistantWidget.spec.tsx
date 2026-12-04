import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "@/features/auth/auth-context.ts";
import {
  AI_CHECKOUT_DRAFT_TYPE,
  AI_STARTER_OPTIONS,
  AI_STREAM_EVENTS,
  AI_TOOL_NAMES,
} from "../constants/ai-assistant.constants.ts";
import { aiAssistantService } from "../services/ai-assistant.service.ts";
import { AiAssistantWidget } from "./AiAssistantWidget.tsx";

function renderWidget(isSignedIn = false) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider
        value={{
          status: isSignedIn ? "signedIn" : "guest",
          user: isSignedIn
            ? ({ id: "u1", displayName: "Minh Anh" } as never)
            : null,
          login: vi.fn(),
          logout: vi.fn(),
        }}
      >
        <AiAssistantWidget />
      </AuthContext.Provider>
    </MemoryRouter>,
  );
}

describe("AiAssistantWidget (AC-1, AC-2, AC-4)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("opens overlay dialog from floating launcher, shows body starters, and closes on X or Escape", async () => {
    renderWidget(false);

    const fab = screen.getByRole("button", { name: "Mở Trợ lý mua sắm AI" });
    await userEvent.click(fab);

    expect(
      screen.getByRole("region", { name: "Hộp thoại Trợ lý mua sắm Ecom" }),
    ).toBeInTheDocument();
    const starterButton = screen
      .getByText(AI_STARTER_OPTIONS.GUEST[0].label)
      .closest("button");
    expect(starterButton).toBeInTheDocument();
    expect(starterButton?.className).toContain("justify-between");
    expect(starterButton?.className).not.toContain("justify-center");

    await userEvent.click(
      screen.getByRole("button", { name: "Đóng hộp thoại" }),
    );
    expect(
      screen.queryByRole("region", { name: "Hộp thoại Trợ lý mua sắm Ecom" }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Mở Trợ lý mua sắm AI" }),
    );
    await userEvent.keyboard("{Escape}");
    expect(
      screen.queryByRole("region", { name: "Hộp thoại Trợ lý mua sắm Ecom" }),
    ).not.toBeInTheDocument();
  });

  it("hides starters after selecting one, renders checkout draft CTA, and resets cleanly via SquarePen button", async () => {
    vi.spyOn(aiAssistantService, "sendMessageStream").mockImplementationOnce(
      async (_params, handlers) => {
        handlers.onEvent({
          type: AI_STREAM_EVENTS.TEXT_DELTA,
          delta: "Đây là tóm tắt đơn:",
        });
        handlers.onEvent({
          type: AI_STREAM_EVENTS.TOOL_FINISHED,
          toolName: AI_TOOL_NAMES.PREPARE_CHECKOUT_DRAFT,
          output: {
            type: AI_CHECKOUT_DRAFT_TYPE,
            items: [
              {
                skuId: "sku-1",
                productName: "Áo Thun Đen Cotton",
                skuAttributes: "Đen, M",
                quantity: 2,
                unitPrice: 250000,
                lineTotal: 500000,
              },
            ],
            subtotal: 500000,
            voucherCode: "SALE50",
            discountAmount: 50000,
            estimatedShippingFee: 32000,
            estimatedTotal: 482000,
            addressId: "addr-1",
            warnings: [],
          },
        });
      },
    );

    renderWidget(true);
    await userEvent.click(
      screen.getByRole("button", { name: "Mở Trợ lý mua sắm AI" }),
    );

    const starterBtn = screen.getByText(AI_STARTER_OPTIONS.CUSTOMER[1].label);
    await userEvent.click(starterBtn);

    expect(
      screen.queryByText(AI_STARTER_OPTIONS.CUSTOMER[0].label),
    ).not.toBeInTheDocument();
    const checkoutLink = await screen.findByRole("link", {
      name: /Đi tới trang Thanh toán/,
    });
    expect(checkoutLink).toHaveAttribute(
      "href",
      "/checkout?addressId=addr-1&voucherCode=SALE50",
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Cuộc trò chuyện mới" }),
    );
    expect(
      screen.getByText(AI_STARTER_OPTIONS.CUSTOMER[0].label),
    ).toBeInTheDocument();
  });

  it("opens overlay dialog when openAiAssistant custom event is dispatched", async () => {
    const { openAiAssistant } = await import("../events.ts");
    const { act } = await import("@testing-library/react");
    renderWidget(false);

    expect(
      screen.queryByRole("region", { name: "Hộp thoại Trợ lý mua sắm Ecom" }),
    ).not.toBeInTheDocument();

    act(() => {
      openAiAssistant();
    });

    expect(
      screen.getByRole("region", { name: "Hộp thoại Trợ lý mua sắm Ecom" }),
    ).toBeInTheDocument();
  });
});
