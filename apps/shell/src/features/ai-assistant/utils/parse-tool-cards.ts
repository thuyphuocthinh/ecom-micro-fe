import {
  AI_CHECKOUT_DRAFT_TYPE,
  AI_SUPPORT_TICKET_CREATED_TYPE,
  AI_TOOL_NAMES,
} from "../constants/ai-assistant.constants.ts";
import type {
  AiCheckoutDraftData,
  AiCheckoutDraftItem,
  AiProductCardData,
  AiSupportTicketCardData,
} from "../types/ai-chat.types.ts";

export interface ParsedToolUiCards {
  productCards?: AiProductCardData[];
  checkoutDraft?: AiCheckoutDraftData;
  supportTicket?: AiSupportTicketCardData;
}

const MAX_CARDS_PER_MESSAGE = 3;

function parseJsonPayload(output: unknown): Record<string, unknown> | null {
  if (typeof output === "string") {
    try {
      const parsed: unknown = JSON.parse(output);
      return parsed && typeof parsed === "object"
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }
  return output && typeof output === "object"
    ? (output as Record<string, unknown>)
    : null;
}

function toSafeImageUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  ) {
    return trimmed;
  }
  return null;
}

function toProductCard(raw: unknown): AiProductCardData | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  if (
    typeof item.id !== "string" ||
    typeof item.name !== "string" ||
    typeof item.minPrice !== "number"
  ) {
    return null;
  }

  return {
    id: item.id,
    slug: typeof item.slug === "string" && item.slug ? item.slug : item.id,
    name: item.name,
    categoryName:
      typeof item.categoryName === "string" ? item.categoryName : "Sản phẩm",
    thumbnailUrl: toSafeImageUrl(item.thumbnailUrl),
    minPrice: item.minPrice,
    discountPercent:
      typeof item.discountPercent === "number" ? item.discountPercent : 0,
    inStock: Boolean(item.inStock),
  };
}

function toCheckoutDraftItem(raw: unknown): AiCheckoutDraftItem | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  if (
    typeof item.skuId !== "string" ||
    typeof item.productName !== "string" ||
    typeof item.quantity !== "number" ||
    typeof item.unitPrice !== "number"
  ) {
    return null;
  }

  return {
    skuId: item.skuId,
    productName: item.productName,
    skuAttributes:
      typeof item.skuAttributes === "string" ? item.skuAttributes : "",
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    lineTotal:
      typeof item.lineTotal === "number"
        ? item.lineTotal
        : item.quantity * item.unitPrice,
  };
}

function toCheckoutDraft(
  payload: Record<string, unknown>,
): AiCheckoutDraftData | null {
  if (
    payload.type !== AI_CHECKOUT_DRAFT_TYPE ||
    !Array.isArray(payload.items)
  ) {
    return null;
  }

  const items = payload.items
    .map(toCheckoutDraftItem)
    .filter((item): item is AiCheckoutDraftItem => item !== null);
  const warnings = Array.isArray(payload.warnings)
    ? payload.warnings.filter((w): w is string => typeof w === "string")
    : [];

  const addressId =
    typeof payload.addressId === "string" && payload.addressId.trim()
      ? payload.addressId.trim()
      : undefined;
  const rawEstimatedShipping =
    typeof payload.estimatedShippingFee === "number"
      ? payload.estimatedShippingFee
      : undefined;
  const shippingFee =
    rawEstimatedShipping !== undefined
      ? rawEstimatedShipping > 0 || Boolean(addressId)
        ? rawEstimatedShipping
        : undefined
      : typeof payload.shippingFee === "number"
        ? payload.shippingFee
        : undefined;

  return {
    items,
    subtotal: typeof payload.subtotal === "number" ? payload.subtotal : 0,
    voucherCode:
      typeof payload.voucherCode === "string" ? payload.voucherCode : undefined,
    discountAmount:
      typeof payload.discountAmount === "number" ? payload.discountAmount : 0,
    shippingFee,
    estimatedTotal:
      typeof payload.estimatedTotal === "number"
        ? payload.estimatedTotal
        : typeof payload.subtotal === "number"
          ? payload.subtotal
          : 0,
    addressId,
    warnings,
  };
}

/** Chuyển kết quả tool MCP thành card hiển thị cho khách hàng, bỏ qua payload lỗi. */
export function parseToolUiCard(
  toolName: string,
  output: unknown,
): ParsedToolUiCards | null {
  const payload = parseJsonPayload(output);
  if (!payload || typeof payload.error === "string") return null;

  if (
    toolName === AI_TOOL_NAMES.SEARCH_PRODUCTS &&
    Array.isArray(payload.items)
  ) {
    const productCards = payload.items
      .map(toProductCard)
      .filter((c): c is AiProductCardData => c !== null)
      .slice(0, MAX_CARDS_PER_MESSAGE);
    return productCards.length > 0 ? { productCards } : null;
  }

  if (toolName === AI_TOOL_NAMES.GET_PRODUCT_DETAIL) {
    const card = toProductCard(payload);
    return card ? { productCards: [card] } : null;
  }

  if (toolName === AI_TOOL_NAMES.PREPARE_CHECKOUT_DRAFT) {
    const draft = toCheckoutDraft(payload);
    return draft ? { checkoutDraft: draft } : null;
  }

  if (
    toolName === AI_TOOL_NAMES.CREATE_SUPPORT_TICKET &&
    payload.type === AI_SUPPORT_TICKET_CREATED_TYPE &&
    typeof payload.ticketId === "string" &&
    typeof payload.ticketCode === "string" &&
    typeof payload.subject === "string"
  ) {
    return {
      supportTicket: {
        ticketId: payload.ticketId,
        ticketCode: payload.ticketCode,
        subject: payload.subject,
        category:
          typeof payload.category === "string" ? payload.category : "OTHER",
        status: typeof payload.status === "string" ? payload.status : "OPEN",
      },
    };
  }

  return null;
}
