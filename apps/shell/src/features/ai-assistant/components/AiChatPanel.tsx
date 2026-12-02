import { useEffect, useRef, useState } from "react";
import { Button, Icon, Spinner, Tooltip } from "@ecom/ui";
import { AI_TOOL_LABELS } from "../constants/ai-assistant.constants.ts";
import type {
  AiChatMessage,
  AiPendingApproval,
  AiSupportTicketCardData,
} from "../types/ai-chat.types.ts";
import { AiChatComposer } from "./AiChatComposer.tsx";
import { AiEscalationForm } from "./AiEscalationForm.tsx";
import { AiMessageBubble } from "./AiMessageBubble.tsx";
import { AiSessionHistoryPanel } from "./AiSessionHistoryPanel.tsx";

type ActivePanelView = "chat" | "history" | "escalation";

export interface AiChatPanelProps {
  isSignedIn: boolean;
  sessionId?: string | null;
  messages: AiChatMessage[];
  isStreaming: boolean;
  isReconnecting: boolean;
  isLoadingHistory?: boolean;
  activeToolName?: string | null;
  reconnectNotice: string | null;
  onSend: (prompt: string, images?: string[]) => void;
  onRetry?: () => void;
  onApprovalDecision?: (
    assistantLocalId: string,
    approval: AiPendingApproval,
    action: "approve" | "reject",
  ) => void;
  onUploadImage?: (file: File) => Promise<string>;
  onSupportTicketCreated?: (ticket: AiSupportTicketCardData) => void;
  onSelectSession?: (sessionId: string) => Promise<boolean>;
  onStop?: () => void;
  onReset: () => void;
  onClose: () => void;
  onNavigate?: () => void;
}

export function AiChatPanel({
  isSignedIn,
  sessionId = null,
  messages,
  isStreaming,
  isReconnecting,
  isLoadingHistory = false,
  activeToolName = null,
  reconnectNotice,
  onSend,
  onRetry,
  onApprovalDecision,
  onUploadImage,
  onSupportTicketCreated,
  onSelectSession,
  onStop,
  onReset,
  onClose,
  onNavigate,
}: AiChatPanelProps) {
  const [activeView, setActiveView] = useState<ActivePanelView>("chat");
  const feedRef = useRef<HTMLDivElement | null>(null);
  const streamingStatusLabel = isReconnecting
    ? "Đang khôi phục kết nối..."
    : activeToolName
      ? (AI_TOOL_LABELS[activeToolName] ?? "Đang xử lý công cụ...")
      : "Đang kiểm tra thông tin...";

  useEffect(() => {
    const container = feedRef.current;
    if (container && activeView === "chat") {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isStreaming, activeView]);

  const effectiveView: ActivePanelView = isSignedIn ? activeView : "chat";

  return (
    <section
      aria-label="Hộp thoại Trợ lý mua sắm Ecom"
      className="pointer-events-auto w-[min(460px,calc(100vw-2rem))] h-[min(620px,calc(100dvh-6rem))] bg-card border border-line rounded-card shadow-2xl flex flex-col overflow-hidden"
    >
      <header className="px-4 py-3 border-b border-line bg-card flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-9 rounded-full bg-brand text-white flex items-center justify-center shrink-0">
            <Icon name="bot" size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-head font-bold text-[15px] text-ink truncate">
                Trợ lý Ecom
              </span>
              <span aria-hidden="true" className="size-2 rounded-full bg-ok" />
            </div>
            <p className="text-xs text-muted truncate">
              {isSignedIn
                ? "Hỗ trợ tìm đồ, giỏ hàng, voucher & đơn hàng"
                : "Tìm kiếm & tư vấn sản phẩm nhanh"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isSignedIn && onSelectSession && (
            <Tooltip
              content={
                effectiveView === "history"
                  ? "Quay lại cuộc trò chuyện"
                  : "Lịch sử trò chuyện"
              }
              side="bottom"
            >
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() =>
                  setActiveView((v) => (v === "history" ? "chat" : "history"))
                }
                aria-label="Lịch sử trò chuyện"
                aria-pressed={effectiveView === "history"}
                className={
                  effectiveView === "history"
                    ? "text-brand bg-brand-tint"
                    : "hover:text-brand hover:bg-brand-tint"
                }
              >
                <Icon name="history" size={17} />
              </Button>
            </Tooltip>
          )}
          {isSignedIn && (
            <Tooltip
              content={
                effectiveView === "escalation"
                  ? "Quay lại trợ lý AI"
                  : "Gặp nhân viên CSKH"
              }
              side="bottom"
            >
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() =>
                  setActiveView((v) =>
                    v === "escalation" ? "chat" : "escalation",
                  )
                }
                aria-label="Gặp nhân viên CSKH"
                aria-pressed={effectiveView === "escalation"}
                className={
                  effectiveView === "escalation"
                    ? "text-brand bg-brand-tint"
                    : "hover:text-brand hover:bg-brand-tint"
                }
              >
                <Icon name="headphones" size={17} />
              </Button>
            </Tooltip>
          )}
          <Tooltip content="Cuộc trò chuyện mới" side="bottom">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                setActiveView("chat");
                onReset();
              }}
              aria-label="Cuộc trò chuyện mới"
              className="hover:text-brand hover:bg-brand-tint"
            >
              <Icon name="square-pen" size={17} />
            </Button>
          </Tooltip>
          <Tooltip content="Đóng" side="bottom">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onClose}
              aria-label="Đóng hộp thoại"
            >
              <Icon name="x" size={18} />
            </Button>
          </Tooltip>
        </div>
      </header>

      {reconnectNotice && effectiveView === "chat" && (
        <div
          role="status"
          className="px-3.5 py-2 text-xs border-b border-line bg-warn-tint text-warn shrink-0"
        >
          {reconnectNotice}
        </div>
      )}

      {effectiveView === "history" && onSelectSession ? (
        <AiSessionHistoryPanel
          activeSessionId={sessionId}
          onSelectSession={onSelectSession}
          onNewChat={onReset}
          onBack={() => setActiveView("chat")}
          onActiveSessionArchived={onReset}
        />
      ) : effectiveView === "escalation" ? (
        <AiEscalationForm
          sessionId={sessionId}
          messages={messages}
          onCancel={() => setActiveView("chat")}
          onCreated={(ticket) => {
            setActiveView("chat");
            onSupportTicketCreated?.({
              ticketId: ticket.id,
              ticketCode: ticket.ticketCode,
              subject: ticket.subject,
              category: ticket.category,
              status: ticket.status,
            });
          }}
        />
      ) : (
        <>
          <div
            ref={feedRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-canvas"
          >
            {isLoadingHistory ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-muted">
                <Spinner className="size-5 text-brand" />
                <span>Đang tải cuộc trò chuyện...</span>
              </div>
            ) : (
              <>
                {messages.map((msg, index) => (
                  <AiMessageBubble
                    key={msg.id}
                    message={msg}
                    isSignedIn={isSignedIn}
                    isLast={index === messages.length - 1}
                    isStreaming={isStreaming}
                    onSelectStarter={onSend}
                    onRetry={onRetry ?? onReset}
                    onApprovalDecision={onApprovalDecision}
                    onNavigate={onNavigate}
                  />
                ))}

                {isStreaming && (
                  <div className="flex justify-start">
                    <div className="rounded-card px-3.5 py-2.5 bg-card border border-line text-xs text-muted inline-flex items-center gap-2">
                      <Spinner className="size-3.5 text-brand" />
                      <span>{streamingStatusLabel}</span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <AiChatComposer
            disabled={isStreaming || isLoadingHistory}
            isStreaming={isStreaming}
            canAttachImages={isSignedIn}
            onUploadImage={onUploadImage}
            onSubmit={onSend}
            onStop={onStop}
          />
        </>
      )}
    </section>
  );
}
