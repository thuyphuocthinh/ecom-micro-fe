import type {
  AiChatMessage,
  AiCheckoutDraftData,
  AiPendingApproval,
  AiProductCardData,
  AiSupportTicketCardData,
} from "../types/ai-chat.types.ts";
import { parseApprovalRequest } from "./parse-approval-request.ts";
import { parseToolUiCard } from "./parse-tool-cards.ts";

function extractTextContent(raw: unknown): string {
  if (typeof raw === "string") return raw.trim();
  if (Array.isArray(raw)) {
    return raw
      .map((part) => {
        if (typeof part === "string") return part;
        if (
          part &&
          typeof part === "object" &&
          typeof (part as { text?: unknown }).text === "string"
        ) {
          return (part as { text: string }).text;
        }
        return "";
      })
      .join("")
      .trim();
  }
  return "";
}

function extractImageAttachments(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const urls: string[] = [];
  for (const item of raw) {
    if (typeof item === "string" && item.trim()) {
      urls.push(item.trim());
      continue;
    }
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const url = typeof record.url === "string" ? record.url.trim() : "";
    if (!url) continue;
    if (record.type === undefined || record.type === "image") {
      urls.push(url);
    }
  }
  return urls.length > 0 ? urls : undefined;
}

function normalizeRole(raw: unknown): "user" | "assistant" | null {
  if (typeof raw !== "string") return null;
  const lower = raw.trim().toLowerCase();
  if (lower === "user") return "user";
  if (lower === "assistant" || lower === "model" || lower === "bot") {
    return "assistant";
  }
  return null;
}

function extractRawList(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  const obj = payload as Record<string, unknown>;
  if (Array.isArray(obj.turns)) return obj.turns;
  if (Array.isArray(obj.messages)) return obj.messages;
  if (Array.isArray(obj.items)) return obj.items;
  if (Array.isArray(obj.data)) return obj.data;
  if (obj.data && typeof obj.data === "object") {
    return extractRawList(obj.data);
  }
  return [];
}

function hydrateCards(metadata: unknown): {
  productCards?: AiProductCardData[];
  checkoutDraft?: AiCheckoutDraftData;
  supportTicket?: AiSupportTicketCardData;
} {
  if (!metadata || typeof metadata !== "object") return {};
  const record = metadata as Record<string, unknown>;
  const toolCalls = Array.isArray(record.toolCalls) ? record.toolCalls : [];

  const productMap = new Map<string, AiProductCardData>();
  let checkoutDraft: AiCheckoutDraftData | undefined;
  let supportTicket: AiSupportTicketCardData | undefined;

  for (const call of toolCalls) {
    if (!call || typeof call !== "object") continue;
    const item = call as Record<string, unknown>;
    const toolName =
      typeof item.tool === "string"
        ? item.tool
        : typeof item.name === "string"
          ? item.name
          : "";
    const rawOutput = item.result ?? item.output ?? item.resultPreview;
    if (!toolName || rawOutput === undefined) continue;

    const parsed = parseToolUiCard(toolName, rawOutput);
    if (!parsed) continue;
    for (const card of parsed.productCards ?? []) {
      productMap.set(card.id, card);
    }
    if (parsed.checkoutDraft) checkoutDraft = parsed.checkoutDraft;
    if (parsed.supportTicket) supportTicket = parsed.supportTicket;
  }

  return {
    ...(productMap.size > 0 ? { productCards: [...productMap.values()] } : {}),
    ...(checkoutDraft ? { checkoutDraft } : {}),
    ...(supportTicket ? { supportTicket } : {}),
  };
}

function extractRootPendingApproval(
  payload: unknown,
  fallbackSessionId?: string,
): AiPendingApproval | null {
  if (!payload || typeof payload !== "object") return null;
  const obj = payload as Record<string, unknown>;
  const raw =
    obj.pendingApproval ??
    (obj.data && typeof obj.data === "object"
      ? (obj.data as Record<string, unknown>).pendingApproval
      : undefined);
  return raw && typeof raw === "object"
    ? parseApprovalRequest(raw as Record<string, unknown>, fallbackSessionId)
    : null;
}

/** Chuyển payload `/ai/history` sang danh sách tin nhắn UI kèm UI cards & pending HITL approval. */
export function parseHistoryMessages(
  payload: unknown,
  sessionId?: string,
): AiChatMessage[] {
  const list = extractRawList(payload);
  const result: AiChatMessage[] = [];
  let hasAttachedApproval = false;

  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const role = normalizeRole(record.role);
    if (!role) continue;

    const content = extractTextContent(record.content ?? record.text);
    const images = extractImageAttachments(record.attachments ?? record.images);
    const cards = role === "assistant" ? hydrateCards(record.metadata) : {};

    let approval: AiPendingApproval | undefined;
    if (
      role === "assistant" &&
      record.metadata &&
      typeof record.metadata === "object"
    ) {
      const metaApproval = (record.metadata as Record<string, unknown>)
        .approval;
      const parsedApproval =
        metaApproval && typeof metaApproval === "object"
          ? parseApprovalRequest(
              metaApproval as Record<string, unknown>,
              sessionId,
            )
          : null;
      if (parsedApproval) {
        approval = parsedApproval;
        hasAttachedApproval = true;
      }
    }

    if (
      !content &&
      !images?.length &&
      !cards.productCards?.length &&
      !cards.checkoutDraft &&
      !cards.supportTicket &&
      !approval
    ) {
      continue;
    }

    const id =
      typeof record.id === "string" && record.id.trim()
        ? record.id.trim()
        : `hist-${role}-${i}`;

    result.push({
      id,
      role,
      content,
      ...(images ? { images } : {}),
      ...cards,
      ...(approval ? { approval } : {}),
    });
  }

  if (!hasAttachedApproval) {
    const rootApproval = extractRootPendingApproval(payload, sessionId);
    if (rootApproval) {
      const targetIdx = result.findLastIndex(
        (m) => m.role === "assistant" && m.id === rootApproval.messageId,
      );
      const lastAssistantIdx =
        targetIdx >= 0
          ? targetIdx
          : result.findLastIndex((m) => m.role === "assistant");
      if (lastAssistantIdx >= 0) {
        result[lastAssistantIdx] = {
          ...result[lastAssistantIdx],
          approval: rootApproval,
        };
      } else {
        result.push({
          id: rootApproval.messageId,
          role: "assistant",
          content: "",
          approval: rootApproval,
        });
      }
    }
  }

  return result;
}
