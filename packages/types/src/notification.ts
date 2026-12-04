export type NotificationScope = "CUSTOMER" | "ADMIN";
export type NotificationCategory = "ORDER" | "SUPPORT" | "VOUCHER";
export type NotificationTargetType = "ORDER" | "SUPPORT_TICKET" | "VOUCHER";

export interface OrderNotificationPayload {
  orderStatus?: string;
  paymentMethod?: "COD" | "ONLINE";
  total?: number;
  amount?: number;
  carrier?: string;
  trackingCode?: string;
}

export interface SupportTicketNotificationPayload {
  ticketCode: string;
  subject?: string;
  status?: string;
  priority?: string;
  messageId?: string;
  senderName?: string;
  preview?: string;
}

export interface VoucherNotificationPayload {
  voucherCode: string;
  voucherName: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  maxDiscount?: number | null;
  minOrderValue: number;
  startsAt: string;
  endsAt: string;
}

export interface NotificationItem {
  id: string;
  scope: NotificationScope;
  category: NotificationCategory | string;
  type: string;
  targetType: NotificationTargetType | string;
  targetId: string;
  title: string;
  body: string;
  payload: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListParams {
  cursor?: string;
  limit?: number;
  category?: NotificationCategory;
  unreadOnly?: boolean;
}

export interface NotificationUnreadCountResponse {
  unreadCount: number;
}

export interface MarkNotificationReadResponse {
  id: string;
  readAt: string;
  unreadCount: number;
}

export interface MarkAllNotificationsReadResponse {
  updatedCount: number;
  readAt?: string;
  unreadCount: number;
}

export type NotificationFilterTab = "ALL" | NotificationCategory;
