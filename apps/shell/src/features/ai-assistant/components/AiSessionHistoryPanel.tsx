import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { AiChatSessionSummaryDto } from "@ecom/api";
import { Button, ConfirmDialog, Icon, Spinner, Tooltip } from "@ecom/ui";
import { useDebouncedValue } from "@/hooks/common/useDebouncedValue.ts";
import { formatRelativeDateTime } from "@/utils/format.ts";
import {
  useAiSessionsQuery,
  useArchiveAiSessionMutation,
  useRenameAiSessionMutation,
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
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, 300);

  const {
    data,
    isPending,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = useAiSessionsQuery({ enabled: true, q: debouncedSearch });

  const archiveMutation = useArchiveAiSessionMutation();
  const renameMutation = useRenameAiSessionMutation();
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [pendingDelete, setPendingDelete] =
    useState<AiChatSessionSummaryDto | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);

  const sessions = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data],
  );
  const isDeleting = archiveMutation.isPending;

  async function handleSelect(sessionId: string) {
    if (openingId || isDeleting || editingId === sessionId) return;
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

  async function handleSaveRename(sessionId: string): Promise<void> {
    const trimmed = editingTitle.trim();
    const original = sessions.find((s) => s.id === sessionId)?.title;
    setEditingId(null);
    if (!trimmed || trimmed === original) return;
    try {
      await renameMutation.mutateAsync({ sessionId, title: trimmed });
      toast.success("Đã đổi tên cuộc trò chuyện");
    } catch {
      // Global api.onError already surfaces user-facing toast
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

      <div className="px-3 py-2 border-b border-line bg-card shrink-0">
        <div className="relative">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm cuộc trò chuyện..."
            aria-label="Tìm cuộc trò chuyện"
            className="w-full h-8 rounded-control border border-line bg-canvas pl-8 pr-3 text-xs text-ink placeholder:text-muted focus:outline-none focus:border-brand"
          />
          <Icon
            name="search"
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
          />
        </div>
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
              {debouncedSearch.trim()
                ? "Không tìm thấy cuộc trò chuyện phù hợp"
                : "Chưa có cuộc trò chuyện nào"}
            </p>
            <p className="text-xs text-muted">
              {debouncedSearch.trim()
                ? "Thử tìm với từ khóa khác nhé."
                : "Các cuộc hội thoại với Trợ lý Ecom sẽ được tự động lưu lại tại đây để bạn xem và chat tiếp bất cứ lúc nào."}
            </p>
          </div>
        ) : (
          <>
            {sessions.map((session) => {
              const isActive = session.id === activeSessionId;
              const isOpening = openingId === session.id;
              const isEditing = editingId === session.id;

              return (
                <div
                  key={session.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => void handleSelect(session.id)}
                  onKeyDown={(e) => {
                    if (isEditing) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      void handleSelect(session.id);
                    }
                  }}
                  aria-current={isActive ? "true" : undefined}
                  className={`group w-full text-left rounded-card border px-3 py-2.5 transition-colors cursor-pointer flex items-start gap-2 ${
                    isActive
                      ? "bg-brand-tint/60 border-brand/40"
                      : "bg-card border-line hover:border-brand/40 hover:bg-brand-tint/20"
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      {isEditing ? (
                        <input
                          autoFocus
                          value={editingTitle}
                          maxLength={120}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === "Enter") {
                              void handleSaveRename(session.id);
                            }
                            if (e.key === "Escape") {
                              setEditingId(null);
                            }
                          }}
                          onBlur={() => void handleSaveRename(session.id)}
                          aria-label="Tên cuộc trò chuyện mới"
                          className="w-full h-6 rounded border border-brand bg-card px-1.5 text-[13px] font-semibold text-ink focus:outline-none"
                        />
                      ) : (
                        <p className="text-[13px] font-semibold text-ink truncate">
                          {session.title}
                        </p>
                      )}
                      {!isEditing && (
                        <span className="text-[11px] text-muted shrink-0">
                          {formatRelativeDateTime(session.lastActiveAt)}
                        </span>
                      )}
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
                        <span className="text-brand font-medium">
                          · Đang mở
                        </span>
                      )}
                      {isOpening && (
                        <span className="inline-flex items-center gap-1 text-brand">
                          <Spinner className="size-3 text-brand" />
                          Đang mở...
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <Tooltip content="Đổi tên" side="left">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        disabled={isDeleting || isOpening}
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(session.id);
                          setEditingTitle(session.title);
                        }}
                        aria-label={`Đổi tên cuộc trò chuyện ${session.title}`}
                        className="opacity-70 group-hover:opacity-100"
                      >
                        <Icon name="square-pen" size={14} />
                      </Button>
                    </Tooltip>
                    <Tooltip content="Xóa khỏi lịch sử" side="left">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        disabled={isDeleting || isOpening}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isDeleting && !openingId)
                            setPendingDelete(session);
                        }}
                        aria-label={`Xóa cuộc trò chuyện ${session.title}`}
                        className="opacity-70 group-hover:opacity-100 hover:text-err"
                      >
                        <Icon name="trash" size={14} />
                      </Button>
                    </Tooltip>
                  </div>
                </div>
              );
            })}

            {hasNextPage && (
              <div className="pt-1 flex justify-center">
                <Button
                  variant="secondary"
                  size="sm"
                  loading={isFetchingNextPage}
                  onClick={() => void fetchNextPage()}
                >
                  Tải thêm cuộc trò chuyện
                </Button>
              </div>
            )}
          </>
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
