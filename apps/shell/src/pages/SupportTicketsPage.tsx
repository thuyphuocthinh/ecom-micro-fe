import { useState } from "react";
import { Link } from "react-router";
import { Button, Card, Icon, Spinner, Tag } from "@ecom/ui";
import {
  SUPPORT_CATEGORY_LABELS,
  SUPPORT_STATUS_META,
  SupportTicketForm,
  useMySupportTicketsQuery,
} from "@/features/support";
import { formatDateTime } from "@/utils/format.ts";

export function SupportTicketsPage() {
  const [page, setPage] = useState(1);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const { data, isLoading } = useMySupportTicketsQuery({ page });

  const tickets = data?.data ?? [];
  const meta = data?.meta;
  const totalPages =
    meta?.total && meta?.limit
      ? Math.max(1, Math.ceil(meta.total / meta.limit))
      : 1;

  return (
    <div className="space-y-6">
      <Card className="p-6 bg-white space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div className="space-y-1">
            <h1 className="font-head text-xl font-bold text-ink">
              Yêu cầu hỗ trợ CSKH
            </h1>
            <p className="text-sm text-muted">
              Theo dõi các phiếu hỗ trợ đã tạo và phản hồi từ đội ngũ chăm sóc
              khách hàng.
            </p>
          </div>

          <Button
            variant={showCreateForm ? "ghost" : "primary"}
            size="sm"
            onClick={() => setShowCreateForm((v) => !v)}
          >
            <Icon name={showCreateForm ? "x" : "plus"} size={16} />
            {showCreateForm ? "Đóng biểu mẫu" : "Tạo phiếu hỗ trợ"}
          </Button>
        </div>

        {showCreateForm && (
          <div className="rounded-card border border-line bg-canvas p-4">
            <SupportTicketForm
              onCancel={() => setShowCreateForm(false)}
              onCreated={() => {
                setShowCreateForm(false);
                setPage(1);
              }}
            />
          </div>
        )}

        {isLoading ? (
          <div className="py-12 flex justify-center">
            <Spinner className="size-7 text-brand" />
          </div>
        ) : tickets.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <div className="size-12 rounded-full bg-brand-tint text-brand mx-auto flex items-center justify-center">
              <Icon name="headphones" size={24} />
            </div>
            <p className="font-semibold text-ink">
              Bạn chưa có yêu cầu hỗ trợ nào
            </p>
            <p className="text-sm text-muted max-w-md mx-auto">
              Khi cần nhân viên hỗ trợ về đơn hàng, đổi trả hoặc thanh toán, bạn
              có thể tạo phiếu tại đây hoặc bấm biểu tượng tai nghe ngay trong
              khung chat Trợ lý AI.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {tickets.map((ticket) => {
              const statusMeta = SUPPORT_STATUS_META[ticket.status];
              return (
                <Link
                  key={ticket.id}
                  to={`/account/support/${ticket.id}`}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-canvas/70 -mx-2 px-2 rounded-control transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-brand">
                        #{ticket.ticketCode}
                      </span>
                      <Tag tone={statusMeta.tone}>{statusMeta.label}</Tag>
                      <span className="text-xs text-muted">
                        {SUPPORT_CATEGORY_LABELS[ticket.category]}
                      </span>
                    </div>
                    <p className="font-semibold text-ink truncate">
                      {ticket.subject}
                    </p>
                    <p className="text-xs text-muted">
                      Cập nhật: {formatDateTime(ticket.updatedAt)} ·{" "}
                      {ticket.messageCount} tin nhắn
                      {ticket.assignedTo?.displayName
                        ? ` · Phụ trách: ${ticket.assignedTo.displayName}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 text-sm font-semibold text-brand shrink-0">
                    <span>Xem chi tiết</span>
                    <Icon name="chevron-right" size={16} />
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {meta && totalPages > 1 && (
          <div className="flex items-center justify-between pt-3 border-t border-line text-sm">
            <span className="text-muted">
              Trang {meta.page ?? page} / {totalPages} ({meta.total ?? 0} phiếu)
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Trang trước
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={!meta.hasMore}
                onClick={() => setPage((p) => p + 1)}
              >
                Trang sau
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
