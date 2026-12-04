import type { IconName } from "@/components/common/Icon.tsx";
import {
  formatOrderCode,
  formatVnd,
} from "@/features/orders/utils/order-format.ts";
import { formatVoucherDiscount } from "@/features/vouchers/utils/voucher-format.ts";
import type {
  NotificationCategory,
  NotificationFilterTab,
  NotificationItem,
} from "@/types";

export interface NotificationCopy {
  title: string;
  body: string;
}

export type NotificationCopyInput = Pick<
  NotificationItem,
  "type" | "targetId" | "title" | "body" | "payload"
>;

export type NotificationRouteInput = Pick<
  NotificationItem,
  "targetType" | "targetId" | "payload"
>;

const str = (payload: Record<string, unknown>, key: string) => {
  const val = payload[key];
  return typeof val === "string" && val.trim() ? val.trim() : undefined;
};

const num = (payload: Record<string, unknown>, key: string) => {
  const val = payload[key];
  return typeof val === "number" && Number.isFinite(val) ? val : undefined;
};

const money = (payload: Record<string, unknown>, key: string) => {
  const val = num(payload, key);
  return val !== undefined ? formatVnd(val) : "";
};

const orderCode = (id: string) => formatOrderCode(id) || id;

export const NOTIFICATION_COPY_MAPPERS: Record<
  string,
  (item: NotificationCopyInput) => NotificationCopy | null
> = {
  ORDER_CREATED: (n) => {
    const total = money(n.payload, "total");
    const suffix =
      str(n.payload, "paymentMethod") === "COD"
        ? "đã được đặt và xác nhận."
        : "đang chờ xử lý.";
    return {
      title: "Đặt hàng thành công",
      body: `Đơn #${orderCode(n.targetId)}${total ? ` (${total})` : ""} ${suffix}`,
    };
  },
  ORDER_CONFIRMED: (n) => ({
    title: "Đơn hàng đã được xác nhận",
    body: `Đơn #${orderCode(n.targetId)} đang được chuẩn bị hàng.`,
  }),
  ORDER_SHIPPING: (n) => {
    const carrier = str(n.payload, "carrier");
    const trackingCode = str(n.payload, "trackingCode");
    const details = [
      carrier ? `cho ${carrier}` : "",
      trackingCode ? `(Mã: ${trackingCode})` : "",
    ]
      .filter(Boolean)
      .join(" ");
    return {
      title: "Đơn hàng đang trên đường giao",
      body: `Đơn #${orderCode(n.targetId)} đã giao${details ? ` ${details}` : " đơn vị vận chuyển"}.`,
    };
  },
  ORDER_DELIVERED: (n) => ({
    title: "Giao hàng thành công",
    body: `Đơn #${orderCode(n.targetId)} đã giao tới bạn.`,
  }),
  ORDER_CANCELLED: (n) => ({
    title: "Đơn hàng đã bị hủy",
    body: `Đơn #${orderCode(n.targetId)} đã được hủy.`,
  }),
  ORDER_EXPIRED: (n) => ({
    title: "Đơn hàng hết hạn thanh toán",
    body: `Đơn #${orderCode(n.targetId)} đã quá hạn thanh toán.`,
  }),
  PAYMENT_SUCCEEDED: (n) => {
    const amount = money(n.payload, "amount");
    return {
      title: "Thanh toán thành công",
      body: `Đã nhận${amount ? ` ${amount}` : ""} cho đơn #${orderCode(n.targetId)}.`,
    };
  },
  PAYMENT_FAILED: (n) => {
    const amount = money(n.payload, "amount");
    return {
      title: "Thanh toán chưa thành công",
      body: `Giao dịch${amount ? ` ${amount}` : ""} cho đơn #${orderCode(n.targetId)} thất bại.`,
    };
  },
  PAYMENT_REFUNDED: (n) => {
    const amount = money(n.payload, "amount");
    return {
      title: "Hoàn tiền thành công",
      body: `Đã hoàn${amount ? ` ${amount}` : ""} cho đơn #${orderCode(n.targetId)}.`,
    };
  },
  SUPPORT_STAFF_REPLIED: (n) => {
    const code = str(n.payload, "ticketCode");
    if (!code) return null;
    const sender = str(n.payload, "senderName");
    const preview = str(n.payload, "preview");
    return {
      title: `CSKH đã phản hồi #${code}`,
      body: sender && preview ? `${sender}: "${preview}"` : (preview ?? n.body),
    };
  },
  SUPPORT_TICKET_RESOLVED: (n) => {
    const code = str(n.payload, "ticketCode");
    return code
      ? {
          title: `Yêu cầu #${code} đã giải quyết`,
          body: str(n.payload, "subject") ?? n.body,
        }
      : null;
  },
  SUPPORT_TICKET_CLOSED: (n) => {
    const code = str(n.payload, "ticketCode");
    return code
      ? {
          title: `Yêu cầu #${code} đã đóng`,
          body: str(n.payload, "subject") ?? n.body,
        }
      : null;
  },
  VOUCHER_PUBLISHED: (n) => {
    const code = str(n.payload, "voucherCode");
    const discount = formatVoucherDiscount(
      str(n.payload, "discountType"),
      num(n.payload, "discountValue"),
      num(n.payload, "maxDiscount"),
    );
    if (!code || !discount) return null;

    const name = str(n.payload, "voucherName");
    const minOrder = num(n.payload, "minOrderValue");
    return {
      title: `Mã giảm giá mới: ${code}`,
      body: `Giảm ${discount}${name ? ` (${name})` : ""}${minOrder && minOrder > 0 ? `, đơn từ ${formatVnd(minOrder)}` : ""}.`,
    };
  },
};

export const NOTIFICATION_ROUTE_MAPPERS: Record<
  string,
  (item: NotificationRouteInput) => string
> = {
  ORDER: ({ targetId }) =>
    targetId?.trim()
      ? `/account/orders/${encodeURIComponent(targetId.trim())}`
      : "/account/orders",
  SUPPORT_TICKET: ({ targetId }) =>
    targetId?.trim()
      ? `/account/support/${encodeURIComponent(targetId.trim())}`
      : "/account/support",
  VOUCHER: ({ payload }) => {
    const code = str(payload ?? {}, "voucherCode");
    return code
      ? `/account/vouchers?code=${encodeURIComponent(code)}`
      : "/account/vouchers";
  },
};

export const NOTIFICATION_TARGET_VIEW_MATCHERS: Record<
  string,
  (pathname: string, notification: NotificationItem) => boolean
> = {
  ORDER: (locationWithSearch, n) => {
    const [pathname, search = ""] = locationWithSearch.split("?");
    if (pathname === `/account/orders/${n.targetId}`) return true;
    if (
      (n.type === "ORDER_CREATED" || n.type === "ORDER_CONFIRMED") &&
      (pathname === "/checkout/success" || pathname === "/checkout/payment")
    ) {
      return new URLSearchParams(search).get("orderId") === n.targetId;
    }
    return false;
  },
  SUPPORT_TICKET: (pathname, n) =>
    pathname === `/account/support/${n.targetId}`,
  VOUCHER: (pathname) => pathname.startsWith("/account/vouchers"),
};

export const NOTIFICATION_FILTER_TABS: Array<{
  key: NotificationFilterTab;
  label: string;
}> = [
  { key: "ALL", label: "Tất cả" },
  { key: "ORDER", label: "Đơn hàng" },
  { key: "SUPPORT", label: "Hỗ trợ" },
  { key: "VOUCHER", label: "Voucher" },
];

export const NOTIFICATION_CATEGORY_VISUALS: Record<
  NotificationCategory | string,
  { icon: IconName; badgeClass: string }
> = {
  ORDER: { icon: "orders", badgeClass: "bg-brand-tint text-brand-dark" },
  SUPPORT: { icon: "headphones", badgeClass: "bg-ok-tint text-ok" },
  VOUCHER: { icon: "tag", badgeClass: "bg-warn-tint text-warn" },
};

export const DEFAULT_NOTIFICATION_VISUAL = {
  icon: "bell" as IconName,
  badgeClass: "bg-canvas text-muted",
};
