import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError } from "@ecom/api";
import {
  Button,
  Card,
  Icon,
  ImageAttachmentList,
  ImageUploader,
  Spinner,
  Tag,
  Textarea,
} from "@ecom/ui";
import { toast } from "sonner";
import {
  replySupportTicketSchema,
  SUPPORT_CATEGORY_LABELS,
  SUPPORT_STATUS_META,
  useMySupportTicketDetailQuery,
  useReplySupportTicketMutation,
  type ReplySupportTicketFormData,
} from "@/features/support";
import { uploadService } from "@/services/upload.service.ts";
import { formatDateTime } from "@/utils/format.ts";

export function SupportTicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    data: ticket,
    isLoading,
    isError,
  } = useMySupportTicketDetailQuery(id);
  const replyMutation = useReplySupportTicketMutation(id ?? "");
  const [attachments, setAttachments] = useState<string[]>([]);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messageCount = ticket?.messages.length ?? 0;

  useEffect(() => {
    const el = messagesContainerRef.current;
    if (!el || messageCount === 0) return;
    el.scrollTop = el.scrollHeight;
  }, [ticket?.id, messageCount]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReplySupportTicketFormData>({
    resolver: zodResolver(replySupportTicketSchema),
    mode: "onTouched",
    defaultValues: { body: "" },
  });

  const onSubmit = async (data: ReplySupportTicketFormData) => {
    try {
      await replyMutation.mutateAsync({
        body: data.body,
        attachments: attachments.length > 0 ? attachments : undefined,
      });
      reset();
      setAttachments([]);
    } catch {
      // Backend error is intercepted by api.onError and displayed as toast
    }
  };

  if (isLoading) {
    return (
      <Card className="p-12 bg-white flex justify-center">
        <Spinner className="size-7 text-brand" />
      </Card>
    );
  }

  if (isError || !ticket) {
    return (
      <Card className="p-8 bg-white text-center space-y-3">
        <p className="font-semibold text-ink">
          Không tìm thấy phiếu hỗ trợ này.
        </p>
        <Link
          to="/account/support"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
        >
          <Icon name="arrow-left" size={16} />
          <span>Quay lại danh sách yêu cầu hỗ trợ</span>
        </Link>
      </Card>
    );
  }

  const statusMeta = SUPPORT_STATUS_META[ticket.status];

  return (
    <Card className="p-6 bg-white space-y-5">
      {/* Header & Back link */}
      <div className="space-y-3 border-b border-line pb-4">
        <Link
          to="/account/support"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:text-brand transition-colors"
        >
          <Icon name="arrow-left" size={15} />
          <span>Danh sách yêu cầu hỗ trợ</span>
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-brand">
                #{ticket.ticketCode}
              </span>
              <Tag tone={statusMeta.tone}>{statusMeta.label}</Tag>
              <Tag tone="default">
                {SUPPORT_CATEGORY_LABELS[ticket.category]}
              </Tag>
            </div>
            <h1 className="font-head text-lg font-bold text-ink leading-snug">
              {ticket.subject}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
          <span className="inline-flex items-center gap-1">
            <Icon name="clock" size={13} />
            Tạo lúc {formatDateTime(ticket.createdAt)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Icon name="headphones" size={13} />
            Phụ trách:{" "}
            <strong className="font-medium text-ink">
              {ticket.assignedTo?.displayName ||
                ticket.assignedTo?.email ||
                "Đang chờ tiếp nhận"}
            </strong>
          </span>
          {ticket.orderId && (
            <Link
              to={`/account/orders/${ticket.orderId}`}
              className="inline-flex items-center gap-1 font-mono font-medium text-brand hover:underline"
            >
              <Icon name="package" size={13} />
              Đơn #{ticket.orderId}
            </Link>
          )}
        </div>
      </div>

      {/* Tóm tắt hội thoại bàn giao từ AI */}
      {ticket.aiHandoverSummary && (
        <div className="rounded-card border border-brand/20 bg-brand-tint/70 p-3.5 space-y-1.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-brand-dark">
            <Icon name="bot" size={15} />
            <span>Tóm tắt cuộc trò chuyện AI đính kèm</span>
          </div>
          <p className="whitespace-pre-wrap text-ink-2 leading-relaxed">
            {ticket.aiHandoverSummary}
          </p>
        </div>
      )}

      {/* Luồng tin nhắn dạng chat bubble gọn gàng */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-semibold text-muted">
          <span>Lịch sử trao đổi ({ticket.messages.length})</span>
        </div>

        <div
          ref={messagesContainerRef}
          role="log"
          aria-label="Lịch sử trao đổi"
          tabIndex={0}
          className="max-h-[min(460px,55dvh)] overflow-y-auto overscroll-contain rounded-card border border-line bg-canvas p-4 space-y-4"
        >
          {ticket.messages.map((msg) => {
            const isStaff = msg.senderType === "STAFF";
            if (isStaff) {
              return (
                <div key={msg.id} className="flex items-start gap-2.5">
                  <div className="size-8 rounded-full bg-brand-tint text-brand flex items-center justify-center shrink-0 mt-0.5">
                    <Icon name="headphones" size={15} />
                  </div>
                  <div className="max-w-[82%] space-y-1">
                    <div className="flex items-center gap-2 text-[11.5px]">
                      <span className="font-semibold text-ink">
                        {msg.senderName}
                      </span>
                      <span className="rounded-full bg-brand-tint px-1.5 py-0.5 text-[10px] font-semibold text-brand-dark">
                        CSKH
                      </span>
                      <span className="text-muted">
                        {formatDateTime(msg.createdAt)}
                      </span>
                    </div>
                    <div className="rounded-2xl rounded-tl-xs bg-white border border-line px-4 py-2.5 text-sm text-ink leading-relaxed shadow-2xs whitespace-pre-wrap break-words">
                      {msg.body}
                      <ImageAttachmentList
                        urls={msg.attachments}
                        className="mt-2 gap-1.5"
                      />
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex flex-col items-end gap-1">
                <div className="flex items-center gap-2 text-[11.5px] text-muted">
                  <span>{formatDateTime(msg.createdAt)}</span>
                  <span className="font-semibold text-ink">Bạn</span>
                </div>
                <div className="max-w-[82%] rounded-2xl rounded-tr-xs bg-brand text-white px-4 py-2.5 text-sm leading-relaxed shadow-xs whitespace-pre-wrap break-words">
                  {msg.body}
                  <ImageAttachmentList
                    urls={msg.attachments}
                    className="mt-2 gap-1.5"
                    imageClassName="border-white/25"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Khu vực phản hồi */}
      {ticket.status === "CLOSED" ? (
        <div className="rounded-control border border-line bg-canvas p-3.5 text-xs text-muted text-center">
          Phiếu hỗ trợ này đã được đóng. Nếu bạn cần hỗ trợ vấn đề mới, vui lòng
          tạo phiếu khác.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="pt-4 border-t border-line space-y-3"
        >
          <Textarea
            label="Gửi thêm thông tin cho CSKH"
            rows={3}
            placeholder="Nhập nội dung phản hồi bổ sung..."
            maxLength={4000}
            error={errors.body?.message}
            {...register("body")}
          />
          <ImageUploader
            urls={attachments}
            disabled={replyMutation.isPending || isSubmitting}
            maxCount={5}
            onChange={setAttachments}
            onUpload={async (file) => {
              const uploaded = await uploadService.uploadImage(
                file,
                "support-tickets",
                { silent: true },
              );
              return uploaded.url;
            }}
            onLimitReached={(max) =>
              toast.warning(`Tối đa ${max} ảnh đính kèm mỗi tin nhắn`)
            }
            extractErrorMessage={(err) =>
              err instanceof ApiError
                ? err.userMessage
                : err instanceof Error
                  ? err.message
                  : "Không thể tải ảnh lên lúc này."
            }
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={replyMutation.isPending || isSubmitting}
            >
              <Icon name="send" size={15} />
              Gửi phản hồi
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
