import { Button, Icon, Image, Tooltip } from "@ecom/ui";
import { useSmoothStreamedText } from "../hooks/useSmoothStreamedText.ts";
import type {
  AiChatMessage,
  AiPendingApproval,
} from "../types/ai-chat.types.ts";
import { AiApprovalCard } from "./AiApprovalCard.tsx";
import { AiCheckoutDraftCard } from "./AiCheckoutDraftCard.tsx";
import { AiMarkdownContent } from "./AiMarkdownContent.tsx";
import { AiProductCard } from "./AiProductCard.tsx";
import { AiStarterOptions } from "./AiStarterOptions.tsx";
import { AiSupportTicketCard } from "./AiSupportTicketCard.tsx";

export interface AiMessageBubbleProps {
  message: AiChatMessage;
  isSignedIn: boolean;
  isLast: boolean;
  isStreaming: boolean;
  onSelectStarter: (prompt: string) => void;
  onRetry?: () => void;
  onRetryReset?: () => void;
  onApprovalDecision?: (
    assistantLocalId: string,
    approval: AiPendingApproval,
    action: "approve" | "reject",
  ) => void;
  onNavigate?: () => void;
}

export function AiMessageBubble({
  message,
  isSignedIn,
  isLast,
  isStreaming,
  onSelectStarter,
  onRetry,
  onRetryReset,
  onApprovalDecision,
  onNavigate,
}: AiMessageBubbleProps) {
  const handleRetry = onRetry ?? onRetryReset;
  const renderedContent = useSmoothStreamedText(
    message.content,
    message.role === "assistant" && isLast && isStreaming,
  );
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-card rounded-br-xs px-3.5 py-2.5 bg-brand text-white text-[13.5px] leading-relaxed shadow-xs whitespace-pre-line space-y-2">
          {message.images && message.images.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {message.images.map((url) => (
                <Image
                  key={url}
                  src={url}
                  alt="Ảnh đính kèm"
                  className="size-14 rounded-control object-cover border border-white/25"
                  fallback={null}
                />
              ))}
            </div>
          )}
          <div>{message.content}</div>
        </div>
      </div>
    );
  }

  if (message.errorMessage) {
    return (
      <div className="flex justify-start">
        <div className="max-w-[90%] rounded-card p-3.5 bg-err-tint border border-err/25 text-err text-xs flex items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="font-bold">Chưa gửi được tin nhắn</div>
            <p className="leading-relaxed">{message.errorMessage}</p>
          </div>
          <Tooltip content="Thử lại" side="left">
            <Button
              variant="ghost"
              size="icon-sm"
              shape="pill"
              onClick={handleRetry}
              aria-label="Thử lại"
              className="shrink-0"
            >
              <Icon name="rotate-ccw" size={16} className="text-err" />
            </Button>
          </Tooltip>
        </div>
      </div>
    );
  }

  const hasVisibleBody =
    Boolean(message.content) ||
    Boolean(message.productCards?.length) ||
    Boolean(message.checkoutDraft) ||
    Boolean(message.supportTicket) ||
    Boolean(message.approval);

  if (!hasVisibleBody) return null;

  return (
    <div className="space-y-2.5">
      <div className="flex justify-start">
        <div className="max-w-[90%] rounded-card rounded-tl-xs px-3.5 py-2.5 bg-card border border-line text-ink text-[13.5px] leading-relaxed shadow-xs">
          {renderedContent && (
            <AiMarkdownContent
              content={renderedContent}
              onNavigate={onNavigate}
            />
          )}
          {message.productCards?.map((product) => (
            <AiProductCard
              key={product.id}
              product={product}
              onNavigate={onNavigate}
            />
          ))}
          {message.checkoutDraft && (
            <AiCheckoutDraftCard
              draft={message.checkoutDraft}
              onNavigate={onNavigate}
            />
          )}
          {message.supportTicket && (
            <AiSupportTicketCard
              ticket={message.supportTicket}
              onNavigate={onNavigate}
            />
          )}
          {message.approval && onApprovalDecision && (
            <AiApprovalCard
              approval={message.approval}
              disabled={isStreaming}
              onDecision={(action) =>
                onApprovalDecision(message.id, message.approval!, action)
              }
            />
          )}
        </div>
      </div>

      {message.showStarters && isLast && !isStreaming && (
        <AiStarterOptions isSignedIn={isSignedIn} onSelect={onSelectStarter} />
      )}
    </div>
  );
}
