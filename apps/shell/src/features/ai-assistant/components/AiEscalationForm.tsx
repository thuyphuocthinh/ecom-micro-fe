import { useMemo } from "react";
import { Button, Icon } from "@ecom/ui";
import {
  SupportTicketForm,
  type SupportTicketDetail,
} from "@/features/support";
import type { AiChatMessage } from "../types/ai-chat.types.ts";

export interface AiEscalationFormProps {
  sessionId: string | null;
  messages: AiChatMessage[];
  onCancel: () => void;
  onCreated: (ticket: SupportTicketDetail) => void;
}

export function AiEscalationForm({
  sessionId,
  messages,
  onCancel,
  onCreated,
}: AiEscalationFormProps) {
  const transcript = useMemo(
    () =>
      messages
        .filter(
          (m) => m.id !== "welcome" && !m.errorMessage && m.content.trim(),
        )
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 1500) })),
    [messages],
  );

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-canvas">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-line">
        <div className="flex items-center gap-2">
          <Icon name="headphones" size={18} className="text-brand" />
          <h3 className="font-head font-bold text-sm text-ink">
            Chuyển nhân viên CSKH
          </h3>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onCancel}
          className="text-xs"
        >
          Quay lại chat
        </Button>
      </div>

      <p className="text-xs text-muted leading-relaxed">
        Lịch sử cuộc trò chuyện AI gần nhất sẽ được đính kèm tự động để nhân
        viên CSKH nắm ngay bối cảnh và phản hồi cho bạn qua email &amp; mục Yêu
        cầu hỗ trợ.
      </p>

      <SupportTicketForm
        compact
        submitLabel="Gửi yêu cầu CSKH"
        aiSessionId={sessionId}
        transcript={transcript}
        onCancel={onCancel}
        onCreated={onCreated}
      />
    </div>
  );
}
