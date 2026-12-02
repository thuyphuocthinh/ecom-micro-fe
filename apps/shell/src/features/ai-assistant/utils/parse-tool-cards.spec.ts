import { describe, expect, it } from "vitest";
import {
  AI_CHECKOUT_DRAFT_TYPE,
  AI_SUPPORT_TICKET_CREATED_TYPE,
  AI_TOOL_NAMES,
} from "../constants/ai-assistant.constants.ts";
import { parseToolUiCard } from "./parse-tool-cards.ts";

describe("parseToolUiCard", () => {
  it("extracts up to 3 product cards from search_products", () => {
    const output = {
      items: [1, 2, 3, 4].map((i) => ({
        id: `p-${i}`,
        slug: `sp-${i}`,
        name: `Sản phẩm ${i}`,
        categoryName: "Áo",
        thumbnailUrl:
          i === 1 ? "https://cdn.example.com/p-1.jpg" : "javascript:alert(1)",
        minPrice: 100000 * i,
        discountPercent: 10,
        inStock: true,
      })),
    };

    const result = parseToolUiCard(AI_TOOL_NAMES.SEARCH_PRODUCTS, output);
    expect(result?.productCards).toHaveLength(3);
    expect(result?.productCards?.[0]).toMatchObject({
      id: "p-1",
      slug: "sp-1",
      thumbnailUrl: "https://cdn.example.com/p-1.jpg",
      minPrice: 100000,
    });
    expect(result?.productCards?.[1]?.thumbnailUrl).toBeNull();
  });

  it("extracts checkout draft card from prepare_checkout_draft using estimatedShippingFee and addressId", () => {
    const result = parseToolUiCard(
      AI_TOOL_NAMES.PREPARE_CHECKOUT_DRAFT,
      JSON.stringify({
        type: AI_CHECKOUT_DRAFT_TYPE,
        items: [
          {
            skuId: "sku-1",
            productName: "Áo Thun Đen",
            skuAttributes: "color: Đen, size: M",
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
        warnings: ["Cảnh báo tồn kho"],
      }),
    );

    expect(result?.checkoutDraft).toMatchObject({
      subtotal: 500000,
      voucherCode: "SALE50",
      discountAmount: 50000,
      shippingFee: 32000,
      estimatedTotal: 482000,
      addressId: "addr-1",
      warnings: ["Cảnh báo tồn kho"],
    });
  });

  it("omits zero estimatedShippingFee when no addressId was selected", () => {
    const result = parseToolUiCard(AI_TOOL_NAMES.PREPARE_CHECKOUT_DRAFT, {
      type: AI_CHECKOUT_DRAFT_TYPE,
      items: [],
      subtotal: 200000,
      discountAmount: 0,
      estimatedShippingFee: 0,
      estimatedTotal: 200000,
      warnings: [],
    });

    expect(result?.checkoutDraft?.shippingFee).toBeUndefined();
    expect(result?.checkoutDraft?.addressId).toBeUndefined();
  });

  it("extracts support ticket card from create_support_ticket", () => {
    const result = parseToolUiCard(AI_TOOL_NAMES.CREATE_SUPPORT_TICKET, {
      type: AI_SUPPORT_TICKET_CREATED_TYPE,
      ticketId: "tkt_123",
      ticketCode: "TK-4K9A2B",
      subject: "Đơn hàng giao thiếu sản phẩm",
      category: "ORDER_ISSUE",
      status: "OPEN",
    });

    expect(result?.supportTicket).toEqual({
      ticketId: "tkt_123",
      ticketCode: "TK-4K9A2B",
      subject: "Đơn hàng giao thiếu sản phẩm",
      category: "ORDER_ISSUE",
      status: "OPEN",
    });
  });

  it("ignores error payloads and unsupported tools cleanly", () => {
    expect(
      parseToolUiCard(AI_TOOL_NAMES.GET_PRODUCT_DETAIL, { error: "Not found" }),
    ).toBeNull();
    expect(parseToolUiCard("unknown_tool", { items: [] })).toBeNull();
  });
});
