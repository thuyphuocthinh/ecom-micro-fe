export type PaymentMethod = "ONLINE" | "COD";

export interface BasePaymentData {
  id: string;
  orderId: string;
  amount: number;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Discriminated Union cho PaymentResponse.
 * Khi status === "INITIATED", qrCode và payUrl bắt buộc có.
 * Khi ở các trạng thái khác, qrCode và payUrl được định kiểu là null.
 */
export type PaymentResponse =
  | (BasePaymentData & {
      status: "INITIATED";
      qrCode: string;
      payUrl?: string | null;
    })
  | (BasePaymentData & {
      status: "SUCCEEDED";
      qrCode: null;
      payUrl: null;
      paidAt?: string;
    })
  | (BasePaymentData & {
      status: "FAILED" | "EXPIRED" | "REFUND_PENDING" | "REFUNDED";
      qrCode: null;
      payUrl: null;
      failureReason?: string;
    });
