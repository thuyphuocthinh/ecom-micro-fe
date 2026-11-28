import type { AI_STREAM_EVENTS } from "../constants/ai-assistant.constants.ts";

export interface AiProductCardData {
  id: string;
  slug: string;
  name: string;
  categoryName: string;
  thumbnailUrl: string | null;
  minPrice: number;
  discountPercent: number;
  inStock: boolean;
}

export interface AiCheckoutDraftItem {
  skuId: string;
  productName: string;
  skuAttributes: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface AiCheckoutDraftData {
  items: AiCheckoutDraftItem[];
  subtotal: number;
  voucherCode?: string;
  discountAmount: number;
  shippingFee?: number;
  estimatedTotal: number;
  warnings: string[];
}

export interface AiChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  showStarters?: boolean;
  productCards?: AiProductCardData[];
  checkoutDraft?: AiCheckoutDraftData;
  errorMessage?: string;
}

export interface AiChatSendParams {
  prompt: string;
  sessionId?: string;
  isAuthenticated: boolean;
}

export type AiStreamEvent =
  | { type: typeof AI_STREAM_EVENTS.MESSAGE_STARTED; messageId: string }
  | { type: typeof AI_STREAM_EVENTS.TEXT_DELTA; delta: string }
  | { type: typeof AI_STREAM_EVENTS.TEXT_REPLACED; text: string }
  | { type: typeof AI_STREAM_EVENTS.TOOL_STARTED; toolName: string }
  | {
      type: typeof AI_STREAM_EVENTS.TOOL_FINISHED;
      toolName: string;
      output: unknown;
    }
  | { type: typeof AI_STREAM_EVENTS.STREAM_ERROR; message: string };
