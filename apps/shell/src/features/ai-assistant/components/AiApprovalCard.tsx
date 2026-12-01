import { Button, Icon, Tag } from "@ecom/ui";
import { AI_APPROVAL_TOOL_TITLES } from "../constants/ai-assistant.constants.ts";
import type { AiPendingApproval } from "../types/ai-chat.types.ts";

export interface AiApprovalCardProps {
  approval: AiPendingApproval;
  disabled?: boolean;
  onDecision: (action: "approve" | "reject") => void;
}

export function AiApprovalCard({
  approval,
  disabled = false,
  onDecision,
}: AiApprovalCardProps) {
  const isActionable = approval.status === "pending" && !disabled;
  const label = AI_APPROVAL_TOOL_TITLES[approval.toolName] ?? approval.toolName;

  return (
    <div className="mt-2.5 rounded-card border border-line bg-canvas p-3 space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-line">
        <div className="flex items-center gap-1.5 font-bold text-ink min-w-0">
          <Icon name="shield-check" size={15} className="text-brand shrink-0" />
          <span className="truncate">{label}</span>
        </div>
        <Tag
          tone={
            approval.status === "approved"
              ? "ok"
              : approval.status === "rejected"
                ? "err"
                : "warn"
          }
        >
          {approval.status === "approved"
            ? "Đã xác nhận"
            : approval.status === "rejected"
              ? "Đã từ chối"
              : "Chờ xác nhận"}
        </Tag>
      </div>

      <p className="text-ink-2 leading-relaxed">{approval.summary}</p>

      {approval.preview && approval.preview !== approval.summary && (
        <div className="rounded-control bg-card border border-line p-2 font-mono text-[11px] text-ink whitespace-pre-wrap break-words">
          {approval.preview}
        </div>
      )}

      {approval.status === "pending" && (
        <div className="flex items-center gap-2 pt-1">
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!isActionable}
            onClick={() => onDecision("approve")}
            className="flex-1"
          >
            <Icon name="check" size={14} />
            Xác nhận
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={!isActionable}
            onClick={() => onDecision("reject")}
            className="flex-1"
          >
            <Icon name="x" size={14} />
            Từ chối
          </Button>
        </div>
      )}
    </div>
  );
}
