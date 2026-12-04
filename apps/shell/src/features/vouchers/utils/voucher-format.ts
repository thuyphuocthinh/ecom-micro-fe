import { formatVnd } from "@/features/orders/utils/order-format.ts";

export const VOUCHER_REASON_LABELS: Record<string, string> = {
  BELOW_MINIMUM: "Chưa đạt giá trị đơn tối thiểu",
  NO_DISCOUNT: "Không áp dụng giảm giá cho giỏ hiện tại",
  USED_UP: "Mã đã hết lượt sử dụng",
  USER_LIMIT_REACHED: "Bạn đã dùng tối đa số lượt cho mã này",
};

export function formatVoucherDiscount(
  discountType: string | undefined,
  value: number | undefined,
  maxDiscount?: number | null,
): string | null {
  if (value === undefined) return null;
  if (discountType === "FIXED_AMOUNT") return formatVnd(value);
  if (discountType === "PERCENTAGE") {
    const cap =
      maxDiscount !== null && maxDiscount !== undefined && maxDiscount > 0
        ? ` tối đa ${formatVnd(maxDiscount)}`
        : "";
    return `${value}%${cap}`;
  }
  return null;
}
