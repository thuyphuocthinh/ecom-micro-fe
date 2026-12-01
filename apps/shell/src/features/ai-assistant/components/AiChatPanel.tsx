import { useEffect, useRef } from "react";
import { Button, Icon, Spinner, Tooltip } from "@ecom/ui";
import type { AiChatMessage } from "../types/ai-chat.types.ts";
import { AiChatComposer } from "./AiChatComposer.tsx";
import { AiMessageBubble } from "./AiMessageBubble.tsx";

export interface AiChatPanelProps {
  isSignedIn: boolean;
  messages: AiChatMessage[];
  isStreaming: boolean;
  isReconnecting: boolean;
  reconnectNotice: string | null;
  onSend: (prompt: string) => void;
  onStop?: () => void;
  onReset: () => void;
  onClose: () => void;
  onNavigate?: () => void;
}

export function AiChatPanel({
  isSignedIn,
  messages,
  isStreaming,
  isReconnecting,
  reconnectNotice,
  onSend,
  onStop,
  onReset,
  onClose,
  onNavigate,
}: AiChatPanelProps) {
  const feedRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = feedRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isStreaming]);

  return (
    <section
      aria-label="Hộp thoại Trợ lý mua sắm Ecom"
      className="pointer-events-auto w-[min(395px,calc(100vw-2rem))] h-[545px] max-h-[calc(100dvh-6.5rem)] bg-card border border-line rounded-card shadow-2xl flex flex-col overflow-hidden"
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
          <Tooltip content="Cuộc trò chuyện mới" side="bottom">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onReset}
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

      {reconnectNotice && (
        <div
          role="status"
          className="px-3.5 py-2 text-xs border-b border-line bg-warn-tint text-warn shrink-0"
        >
          {reconnectNotice}
        </div>
      )}

      <div
        ref={feedRef}
        className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-canvas"
      >
        {messages.map((msg, index) => (
          <AiMessageBubble
            key={msg.id}
            message={msg}
            isSignedIn={isSignedIn}
            isLast={index === messages.length - 1}
            isStreaming={isStreaming}
            onSelectStarter={onSend}
            onRetryReset={onReset}
            onNavigate={onNavigate}
          />
        ))}

        {isStreaming && (
          <div className="flex justify-start">
            <div className="rounded-card px-3.5 py-2.5 bg-card border border-line text-xs text-muted inline-flex items-center gap-2">
              <Spinner className="size-3.5 text-brand" />
              <span>
                {isReconnecting
                  ? "Đang khôi phục kết nối..."
                  : "Đang kiểm tra thông tin..."}
              </span>
            </div>
          </div>
        )}
      </div>

      <AiChatComposer
        disabled={isStreaming}
        isStreaming={isStreaming}
        onSubmit={onSend}
        onStop={onStop}
      />
    </section>
  );
}
