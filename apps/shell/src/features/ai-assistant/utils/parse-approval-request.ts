import type { AiPendingApproval } from "../types/ai-chat.types.ts";

function extractToolName(rawTool: unknown, fallbackToolName: unknown): string {
  if (typeof rawTool === "string" && rawTool.trim()) {
    return rawTool.trim();
  }
  if (rawTool && typeof rawTool === "object") {
    const toolObj = rawTool as Record<string, unknown>;
    if (typeof toolObj.name === "string" && toolObj.name.trim()) {
      return toolObj.name.trim();
    }
    if (typeof toolObj.toolName === "string" && toolObj.toolName.trim()) {
      return toolObj.toolName.trim();
    }
  }
  if (typeof fallbackToolName === "string" && fallbackToolName.trim()) {
    return fallbackToolName.trim();
  }
  return "";
}

function formatPreview(rawPreview: unknown): string | undefined {
  if (typeof rawPreview === "string") {
    const trimmed = rawPreview.trim();
    return trimmed || undefined;
  }
  if (rawPreview && typeof rawPreview === "object") {
    try {
      const json = JSON.stringify(rawPreview, null, 2);
      return json && json !== "{}" ? json : undefined;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

/** Chuyển event `data-approval` từ repo Agents (cả dạng tool string lẫn object `{ provider, name, args }`) sang model HITL approval sạch cho UI. */
export function parseApprovalRequest(
  raw: Record<string, unknown>,
  fallbackSessionId: string | null,
): AiPendingApproval | null {
  const payload =
    raw.data && typeof raw.data === "object"
      ? (raw.data as Record<string, unknown>)
      : raw;

  const toolName = extractToolName(payload.tool, payload.toolName);
  const messageId =
    typeof payload.messageId === "string" ? payload.messageId.trim() : "";
  const sessionId =
    typeof payload.sessionId === "string" && payload.sessionId.trim()
      ? payload.sessionId.trim()
      : (fallbackSessionId?.trim() ?? "");

  if (!toolName || !messageId || !sessionId) return null;

  const summary =
    typeof payload.friendlySummary === "string" &&
    payload.friendlySummary.trim()
      ? payload.friendlySummary.trim()
      : typeof payload.summary === "string" && payload.summary.trim()
        ? payload.summary.trim()
        : "Hành động này cần bạn xác nhận trước khi thực thi.";

  const preview = formatPreview(payload.preview);

  return {
    sessionId,
    messageId,
    toolName,
    summary,
    preview,
    status: "pending",
  };
}
