import type {
  OrderPaymentStatus,
  OrderRangeKey,
  OrderStatus,
  OrderTabKey,
} from "@/types";

export interface OrderStatusMeta {
  label: string;
  bg: string;
  fg: string;
  tone: "brand" | "ok" | "warn" | "default" | "sale";
}

export const ORDER_STATUS_MAP: Record<OrderStatus, OrderStatusMeta> = {
  PENDING: {
    label: "Chờ thanh toán",
    bg: "#fff3d6",
    fg: "#8a5a00",
    tone: "warn",
  },
  PAYMENT_PROCESSING: {
    label: "Chờ thanh toán",
    bg: "#fff3d6",
    fg: "#8a5a00",
    tone: "warn",
  },
  CONFIRMED: {
    label: "Đã xác nhận",
    bg: "#eaf0ff",
    fg: "#2559c9",
    tone: "brand",
  },
  SHIPPING: {
    label: "Đang giao",
    bg: "#eaf0ff",
    fg: "#2559c9",
    tone: "brand",
  },
  DELIVERED: {
    label: "Đã giao",
    bg: "#e3f5ee",
    fg: "#0b7a55",
    tone: "ok",
  },
  CANCELLED: {
    label: "Đã huỷ",
    bg: "#f1f3f6",
    fg: "#5b6472",
    tone: "default",
  },
  EXPIRED: {
    label: "Hết hạn thanh toán",
    bg: "#f1f3f6",
    fg: "#5b6472",
    tone: "default",
  },
};

export function getOrderStatusMeta(status: OrderStatus): OrderStatusMeta {
  return (
    ORDER_STATUS_MAP[status] ?? {
      label: status,
      bg: "#f1f3f6",
      fg: "#5b6472",
      tone: "default",
    }
  );
}

export function isOrderCancellable(status: OrderStatus): boolean {
  return status === "PENDING" || status === "CONFIRMED";
}

export function isOrderRebuyable(status: OrderStatus): boolean {
  return (
    status === "DELIVERED" || status === "CANCELLED" || status === "EXPIRED"
  );
}

export function isOrderPayable(status: OrderStatus): boolean {
  return status === "PENDING" || status === "PAYMENT_PROCESSING";
}

export const ORDER_PAYMENT_STATUS_META: Record<
  OrderPaymentStatus,
  { label: string; tone: OrderStatusMeta["tone"] }
> = {
  COD_UNPAID: { label: "Thanh toán khi nhận", tone: "warn" },
  COD_PAID: { label: "Đã thu tiền", tone: "ok" },
  NOT_REQUIRED: { label: "Không thu tiền", tone: "default" },
  UNPAID: { label: "Chờ thanh toán", tone: "warn" },
  PAID: { label: "Đã thanh toán", tone: "ok" },
  REFUND_PENDING: { label: "Đang hoàn tiền", tone: "warn" },
  REFUNDED: { label: "Đã hoàn tiền", tone: "default" },
};

export const CANCELLED_LIST_NOTE: Record<OrderPaymentStatus, string> = {
  COD_UNPAID: "Đơn hàng đã được huỷ.",
  COD_PAID: "Đơn hàng đã được huỷ.",
  NOT_REQUIRED: "Đơn hàng đã được huỷ.",
  UNPAID: "Đơn hàng đã được huỷ.",
  PAID: "Đơn hàng đã được huỷ. Tiền sẽ được hoàn lại tự động.",
  REFUND_PENDING: "Đơn hàng đã được huỷ. Tiền đang được hoàn lại tự động.",
  REFUNDED: "Đơn hàng đã được huỷ. Tiền đã được hoàn lại.",
};

export function getCancelledBannerMessage(
  orderStatus: OrderStatus,
  paymentStatus: OrderPaymentStatus,
  formattedTotal: string,
): string {
  if (orderStatus === "EXPIRED") {
    return "Đơn hàng đã hết thời gian thanh toán và hàng đã trả về kho.";
  }
  switch (paymentStatus) {
    case "REFUNDED":
      return `Hàng đã trả về kho. Số tiền ${formattedTotal} đã được hoàn lại tự động.`;
    case "REFUND_PENDING":
    case "PAID":
      return `Hàng đã trả về kho. Số tiền ${formattedTotal} sẽ được hoàn lại tự động, thường trong vài phút. Bạn không cần làm gì thêm.`;
    default:
      return "Đơn hàng đã được huỷ và hàng đã trả về kho.";
  }
}

export function mapTabToStatusParam(tab: OrderTabKey): string | undefined {
  switch (tab) {
    case "waiting":
      return "PENDING,PAYMENT_PROCESSING";
    case "confirmed":
      return "CONFIRMED";
    case "shipping":
      return "SHIPPING";
    case "delivered":
      return "DELIVERED";
    case "closed":
      return "CANCELLED,EXPIRED";
    case "all":
    default:
      return undefined;
  }
}

export function calculateDateRange(
  range: OrderRangeKey | undefined,
  from?: string,
  to?: string,
): {
  createdFrom?: string;
  createdTo?: string;
  isValid: boolean;
  error?: string;
} {
  if (!range || range === "all") return { isValid: true };

  const now = new Date();
  if (range === "30d") {
    const d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return { createdFrom: d.toISOString(), isValid: true };
  }
  if (range === "3m") {
    const d = new Date(now.getTime() - 92 * 24 * 60 * 60 * 1000);
    return { createdFrom: d.toISOString(), isValid: true };
  }
  if (range === "year") {
    const d = new Date(now.getFullYear(), 0, 1);
    return { createdFrom: d.toISOString(), isValid: true };
  }
  if (range === "custom") {
    if (from && to && new Date(from) > new Date(to)) {
      return {
        isValid: false,
        error: "Ngày bắt đầu phải trước hoặc cùng ngày kết thúc.",
      };
    }
    return {
      createdFrom: from
        ? new Date(`${from}T00:00:00.000`).toISOString()
        : undefined,
      createdTo: to ? new Date(`${to}T23:59:59.999`).toISOString() : undefined,
      isValid: true,
    };
  }
  return { isValid: true };
}
