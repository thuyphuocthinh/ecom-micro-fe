import type { TagTone } from "@ecom/ui";
import type { SupportTicketCategory, SupportTicketStatus } from "@/types";

export const SUPPORT_CATEGORY_OPTIONS: Array<{
  value: SupportTicketCategory;
  label: string;
}> = [
  { value: "ORDER_ISSUE", label: "Vấn đề đơn hàng / giao vận" },
  { value: "RETURN_REFUND", label: "Đổi trả & hoàn tiền" },
  { value: "PAYMENT", label: "Thanh toán & voucher" },
  { value: "PRODUCT_INQUIRY", label: "Tư vấn sản phẩm" },
  { value: "OTHER", label: "Khác" },
];

export const SUPPORT_CATEGORY_LABELS: Record<SupportTicketCategory, string> = {
  ORDER_ISSUE: "Đơn hàng / giao vận",
  RETURN_REFUND: "Đổi trả & hoàn tiền",
  PAYMENT: "Thanh toán & voucher",
  PRODUCT_INQUIRY: "Tư vấn sản phẩm",
  OTHER: "Khác",
};

export const SUPPORT_STATUS_META: Record<
  SupportTicketStatus,
  { label: string; tone: TagTone }
> = {
  OPEN: { label: "Chờ tiếp nhận", tone: "warn" },
  IN_PROGRESS: { label: "CSKH đang xử lý", tone: "brand" },
  WAITING_CUSTOMER: { label: "CSKH đã phản hồi", tone: "ok" },
  RESOLVED: { label: "Đã giải quyết", tone: "ok" },
  CLOSED: { label: "Đã đóng", tone: "default" },
};
