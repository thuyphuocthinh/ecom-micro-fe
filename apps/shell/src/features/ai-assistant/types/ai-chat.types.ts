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
  addressId?: string;
  warnings: string[];
}

export interface AiPendingApproval {
  sessionId: string;
  /** UUID của checkpoint message do Agents phát trong data-approval. */
  messageId: string;
  toolName: string;
  summary: string;
  preview?: string;
  status: "pending" | "submitting" | "approved" | "rejected";
}

export interface AiUploadedImage {
  url: string;
  mimeType: string;
  sizeBytes: number;
}

export interface AiSupportTicketCardData {
  ticketId: string;
  ticketCode: string;
  subject: string;
  category: string;
  status: string;
}

export interface AiChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  images?: string[];
  showStarters?: boolean;
  productCards?: AiProductCardData[];
  checkoutDraft?: AiCheckoutDraftData;
  supportTicket?: AiSupportTicketCardData;
  approval?: AiPendingApproval;
  errorMessage?: string;
}

export interface AiChatSendParams {
  prompt: string;
  sessionId?: string;
  images?: string[];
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
  | {
      type: typeof AI_STREAM_EVENTS.APPROVAL_REQUESTED;
      rawPayload: Record<string, unknown>;
    }
  | { type: typeof AI_STREAM_EVENTS.STREAM_ERROR; message: string };
