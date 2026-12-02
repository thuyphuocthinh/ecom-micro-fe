import { Link } from "react-router";
import { Icon, Tag } from "@ecom/ui";
import type { AiSupportTicketCardData } from "../types/ai-chat.types.ts";

export interface AiSupportTicketCardProps {
  ticket: AiSupportTicketCardData;
  onNavigate?: () => void;
}

export function AiSupportTicketCard({
  ticket,
  onNavigate,
}: AiSupportTicketCardProps) {
  return (
    <div className="mt-2.5 rounded-card border border-line bg-canvas p-3 space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-line">
        <div className="flex items-center gap-1.5 font-bold text-ink min-w-0">
          <Icon name="headphones" size={15} className="text-brand shrink-0" />
          <span className="truncate">Phiếu hỗ trợ #{ticket.ticketCode}</span>
        </div>
        <Tag tone="brand">Đã tiếp nhận</Tag>
      </div>

      <p className="text-ink-2 leading-relaxed">{ticket.subject}</p>
      <p className="text-[11px] text-muted">
        Nhân viên CSKH sẽ xem tóm tắt cuộc trò chuyện và phản hồi qua email
        &amp; mục Yêu cầu hỗ trợ.
      </p>

      <Link
        to={`/account/support/${ticket.ticketId}`}
        onClick={onNavigate}
        className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
      >
        Xem &amp; theo dõi phiếu hỗ trợ
        <Icon name="chevron-right" size={14} />
      </Link>
    </div>
  );
}
