import {
  AI_STREAM_EVENTS,
  AI_UI_COPY,
  AI_UPSTREAM_ERROR_PREFIX,
  AI_UPSTREAM_EVENTS,
} from "../constants/ai-assistant.constants.ts";
import type { AiStreamEvent } from "../types/ai-chat.types.ts";

export type UpstreamRecord = Record<string, unknown>;

export interface UpstreamChunkMapperOptions {
  defaultErrorMessage?: string;
}

/**
 * Chuyển frame `data-reply` từ Agents/core sang domain event của UI:
 * - Bỏ qua nếu text rỗng để không xóa mất delta đã stream trước đó.
 * - Map text bắt đầu bằng `AI_UPSTREAM_ERROR_PREFIX` sang thông báo lỗi thân thiện.
 */
export function mapDataReplyEvent(
  evt: UpstreamRecord,
  defaultErrorMessage: string = AI_UI_COPY.DEFAULT_ERROR,
): AiStreamEvent | null {
  const payload =
    evt.data && typeof evt.data === "object"
      ? (evt.data as UpstreamRecord)
      : null;
  const text = typeof payload?.text === "string" ? payload.text : null;

  if (!text || text.trim().length === 0) {
    return null;
  }
  if (text.trimStart().startsWith(AI_UPSTREAM_ERROR_PREFIX)) {
    return {
      type: AI_STREAM_EVENTS.STREAM_ERROR,
      message: defaultErrorMessage,
    };
  }
  return {
    type: AI_STREAM_EVENTS.TEXT_REPLACED,
    text,
  };
}

export function normalizeToolName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const colonIdx = trimmed.lastIndexOf(":");
  if (colonIdx >= 0 && colonIdx < trimmed.length - 1) {
    return trimmed.slice(colonIdx + 1).trim();
  }
  return trimmed;
}

export function createUpstreamChunkMapper(
  emit: (event: AiStreamEvent) => void,
  options?: UpstreamChunkMapperOptions,
) {
  const toolNamesByCallId = new Map<string, string>();
  const defaultErrorMessage =
    options?.defaultErrorMessage ?? AI_UI_COPY.DEFAULT_ERROR;

  return (raw: unknown): void => {
    if (!raw || typeof raw !== "object") return;
    const record = raw as UpstreamRecord;
    const type = typeof record.type === "string" ? record.type : "";

    switch (type) {
      case AI_UPSTREAM_EVENTS.START:
        if (typeof record.messageId === "string") {
          emit({
            type: AI_STREAM_EVENTS.MESSAGE_STARTED,
            messageId: record.messageId,
          });
        }
        return;
      case AI_UPSTREAM_EVENTS.TEXT_DELTA:
        if (typeof record.delta === "string") {
          emit({
            type: AI_STREAM_EVENTS.TEXT_DELTA,
            delta: record.delta,
          });
        }
        return;
      case AI_UPSTREAM_EVENTS.DATA_REPLY: {
        const mapped = mapDataReplyEvent(record, defaultErrorMessage);
        if (mapped) emit(mapped);
        return;
      }
      case AI_UPSTREAM_EVENTS.DATA_APPROVAL:
        emit({
          type: AI_STREAM_EVENTS.APPROVAL_REQUESTED,
          rawPayload: record,
        });
        return;
      case AI_UPSTREAM_EVENTS.TOOL_INPUT: {
        const toolName = normalizeToolName(record.toolName);
        if (toolName) {
          if (typeof record.toolCallId === "string" && record.toolCallId) {
            toolNamesByCallId.set(record.toolCallId, toolName);
          }
          emit({ type: AI_STREAM_EVENTS.TOOL_STARTED, toolName });
        }
        return;
      }
      case AI_UPSTREAM_EVENTS.TOOL_OUTPUT: {
        const directName = normalizeToolName(record.toolName);
        const mappedName =
          typeof record.toolCallId === "string"
            ? toolNamesByCallId.get(record.toolCallId)
            : undefined;
        const toolName = directName ?? mappedName ?? null;
        if (toolName) {
          emit({
            type: AI_STREAM_EVENTS.TOOL_FINISHED,
            toolName,
            output: record.output,
          });
        }
        return;
      }
      case AI_UPSTREAM_EVENTS.ERROR:
        if (typeof record.errorText === "string") {
          emit({
            type: AI_STREAM_EVENTS.STREAM_ERROR,
            message: record.errorText,
          });
        }
        return;
    }
  };
}
