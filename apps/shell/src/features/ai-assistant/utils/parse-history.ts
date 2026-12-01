import type { AiChatMessage } from "../types/ai-chat.types.ts";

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

/** Chuyển payload `/ai/history` từ agent-core (`HistoryResponseDto.turns`) sang danh sách tin nhắn UI sạch. */
export function parseHistoryMessages(payload: unknown): AiChatMessage[] {
  const list = extractRawList(payload);
  const result: AiChatMessage[] = [];

  for (let i = 0; i < list.length; i += 1) {
    const item = list[i];
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const role = normalizeRole(record.role);
    if (!role) continue;

    const content = extractTextContent(record.content ?? record.text);
    const images = extractImageAttachments(record.attachments ?? record.images);
    if (!content && !images?.length) continue;

    const id =
      typeof record.id === "string" && record.id.trim()
        ? record.id.trim()
        : `hist-${role}-${i}`;

    result.push({
      id,
      role,
      content,
      ...(images ? { images } : {}),
    });
  }

  return result;
}
