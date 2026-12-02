import { useState } from "react";
import { toast } from "sonner";
import type { AiChatSessionSummaryDto } from "@ecom/api";
import { Button, ConfirmDialog, Icon, Spinner, Tooltip } from "@ecom/ui";
import { formatRelativeDateTime } from "@/utils/format.ts";
import {
  useAiSessionsQuery,
  useArchiveAiSessionMutation,
} from "../hooks/useAiSessionsQuery.ts";

export interface AiSessionHistoryPanelProps {
  activeSessionId: string | null;
  onSelectSession: (sessionId: string) => Promise<boolean>;
  onNewChat: () => void;
  onBack: () => void;
  onActiveSessionArchived: () => void;
}

export function AiSessionHistoryPanel({
  activeSessionId,
  onSelectSession,
  onNewChat,
  onBack,
  onActiveSessionArchived,
}: AiSessionHistoryPanelProps) {
  const { data, isPending, isError, refetch } = useAiSessionsQuery(true);
  const archiveMutation = useArchiveAiSessionMutation();
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<AiChatSessionSummaryDto | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);

  const sessions: AiChatSessionSummaryDto[] = data?.data ?? [];
  const isDeleting = archiveMutation.isPending;

  async function handleSelect(sessionId: string) {
    if (openingId || isDeleting) return;
    setOpenError(null);
    setOpeningId(sessionId);
    const ok = await onSelectSession(sessionId);
    setOpeningId(null);
    if (ok) {
      onBack();
    } else {
      setOpenError("Không tải được nội dung cuộc trò chuyện này. Thử lại nhé.");
    }
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!pendingDelete || isDeleting) return;
    const target = pendingDelete;
    try {
      await archiveMutation.mutateAsync(target.id);
      toast.success("Đã xóa cuộc trò chuyện khỏi lịch sử");
      setPendingDelete(null);
      if (target.id === activeSessionId) {
        onActiveSessionArchived();
      }
    } catch {
      // Global api.onError already surfaces user-facing toast
    }
  }

  return (
    <div className="relative flex-1 flex flex-col min-h-0 bg-canvas">
      <div className="px-3.5 py-2.5 border-b border-line bg-card flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onBack}
            aria-label="Quay lại hội thoại"
          >
            <Icon name="arrow-left" size={16} />
          </Button>
          <span className="text-sm font-semibold text-ink truncate">
            Lịch sử trò chuyện
          </span>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            onNewChat();
            onBack();
          }}
        >
          <Icon name="plus" size={14} />
          <span>Trò chuyện mới</span>
        </Button>
      </div>

      {openError && (
        <div
          role="alert"
          className="px-3.5 py-2 text-xs border-b border-line bg-warn-tint text-warn shrink-0"
        >
          {openError}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {isPending ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-muted">
            <Spinner className="size-5 text-brand" />
            <span>Đang tải lịch sử trò chuyện...</span>
          </div>
        ) : isError ? (
          <div className="py-10 text-center space-y-2.5">
            <p className="text-xs text-muted">
              Chưa tải được danh sách cuộc trò chuyện.
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refetch()}
            >
              Thử lại
            </Button>
          </div>
        ) : sessions.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <div className="size-10 mx-auto rounded-full bg-card border border-line text-muted flex items-center justify-center">
              <Icon name="history" size={18} />
            </div>
            <p className="text-sm font-medium text-ink">
              Chưa có cuộc trò chuyện nào
            </p>
            <p className="text-xs text-muted">
              Các cuộc hội thoại với Trợ lý Ecom sẽ được tự động lưu lại tại đây
              để bạn xem và chat tiếp bất cứ lúc nào.
            </p>
          </div>
        ) : (
          sessions.map((session) => {
            const isActive = session.id === activeSessionId;
            const isOpening = openingId === session.id;

            return (
              <div
                key={session.id}
                role="button"
                tabIndex={0}
                onClick={() => void handleSelect(session.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    void handleSelect(session.id);
                  }
                }}
                aria-current={isActive ? "true" : undefined}
                className={`group w-full text-left rounded-card border px-3 py-2.5 transition-colors cursor-pointer flex items-start gap-2.5 ${
                  isActive
                    ? "bg-brand-tint/60 border-brand/40"
                    : "bg-card border-line hover:border-brand/40 hover:bg-brand-tint/20"
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-semibold text-ink truncate">
                      {session.title}
                    </p>
                    <span className="text-[11px] text-muted shrink-0">
                      {formatRelativeDateTime(session.lastActiveAt)}
                    </span>
                  </div>
                  {session.lastMessagePreview &&
                    session.lastMessagePreview !== session.title && (
                      <p className="text-xs text-muted truncate mt-0.5">
                        {session.lastMessagePreview}
                      </p>
                    )}
                  <div className="flex items-center gap-2 mt-1.5 text-[11px] text-muted">
                    <span>{session.messageCount} lượt hỏi</span>
                    {isActive && (
                      <span className="text-brand font-medium">· Đang mở</span>
                    )}
                    {isOpening && (
                      <span className="inline-flex items-center gap-1 text-brand">
                        <Spinner className="size-3 text-brand" />
                        Đang mở...
                      </span>
                    )}
                  </div>
                </div>

                <Tooltip content="Xóa khỏi lịch sử" side="left">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    disabled={isDeleting || isOpening}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isDeleting && !openingId) setPendingDelete(session);
                    }}
                    aria-label={`Xóa cuộc trò chuyện ${session.title}`}
                    className="opacity-70 group-hover:opacity-100 hover:text-err shrink-0"
                  >
                    <Icon name="trash" size={14} />
                  </Button>
                </Tooltip>
              </div>
            );
          })
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        contained
        variant="danger"
        title="Xóa cuộc trò chuyện?"
        description={
          <>
            Bạn có chắc muốn xóa{" "}
            <strong className="text-ink break-words">
              “{pendingDelete?.title}”
            </strong>{" "}
            khỏi lịch sử? Hành động này không thể hoàn tác.
          </>
        }
        confirmText="Xóa cuộc trò chuyện"
        loading={isDeleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
