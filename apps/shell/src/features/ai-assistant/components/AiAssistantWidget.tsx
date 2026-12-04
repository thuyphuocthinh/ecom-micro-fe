import { useEffect, useState } from "react";
import { Button, Icon, Tooltip } from "@ecom/ui";
import { AI_ASSISTANT_OPEN_EVENT } from "../events.ts";
import { useAiAssistantChat } from "../hooks/useAiAssistantChat.ts";
import { AiChatPanel } from "./AiChatPanel.tsx";

export function AiAssistantWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const chat = useAiAssistantChat();

  useEffect(() => {
    const onOpen = () => setIsOpen(true);
    window.addEventListener(AI_ASSISTANT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(AI_ASSISTANT_OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [isOpen]);

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3 pointer-events-none">
      {isOpen && (
        <AiChatPanel
          isSignedIn={chat.isSignedIn}
          sessionId={chat.sessionId}
          messages={chat.messages}
          isStreaming={chat.isStreaming}
          isReconnecting={chat.isReconnecting}
          isLoadingHistory={chat.isLoadingHistory}
          activeToolName={chat.activeToolName}
          reconnectNotice={chat.reconnectNotice}
          onSend={chat.sendMessage}
          onRetry={chat.retryLastFailed}
          onApprovalDecision={chat.decideApproval}
          onUploadImage={chat.uploadImage}
          onSupportTicketCreated={chat.appendSupportTicket}
          onSelectSession={chat.selectSession}
          onStop={chat.stopGenerating}
          onReset={chat.resetChat}
          onClose={() => setIsOpen(false)}
          onNavigate={() => setIsOpen(false)}
        />
      )}

      <div className="pointer-events-auto">
        <Tooltip
          content={
            isOpen ? "Đóng hộp thoại trợ lý" : "Trợ lý mua sắm AI · Hỏi ngay"
          }
          side="left"
        >
          <Button
            variant="primary"
            size="icon-lg"
            shape="pill"
            onClick={() => setIsOpen((v) => !v)}
            aria-expanded={isOpen}
            aria-label={
              isOpen ? "Đóng Trợ lý mua sắm AI" : "Mở Trợ lý mua sắm AI"
            }
            className="shadow-xl transition-transform duration-150 hover:scale-105 active:scale-95 relative"
          >
            <Icon name={isOpen ? "x" : "bot"} size={isOpen ? 22 : 26} />
            <span
              aria-hidden="true"
              className="absolute top-0.5 right-0.5 size-3.5 rounded-full bg-ok border-2 border-card"
            />
          </Button>
        </Tooltip>
      </div>
    </div>
  );
}
