import type { Ref } from "react";
import { Link } from "react-router";
import { Button, Card, Tag, buttonClasses, cx } from "@ecom/ui";
import {
  formatOrderDate,
  formatVnd,
} from "@/features/orders/utils/order-format.ts";
import type { VoucherListItem } from "@/types";
import {
  VOUCHER_REASON_LABELS,
  formatVoucherDiscount,
} from "../utils/voucher-format.ts";

export interface VoucherCardProps {
  voucher: VoucherListItem;
  isHighlighted: boolean;
  cardRef?: Ref<HTMLDivElement>;
  onCopyCode: (code: string) => void;
}

export function VoucherCard({
  voucher,
  isHighlighted,
  cardRef,
  onCopyCode,
}: VoucherCardProps) {
  const discountLabel =
    formatVoucherDiscount(
      voucher.discountType,
      voucher.value,
      voucher.maxDiscount,
    ) ?? String(voucher.value);

  return (
    <Card
      ref={cardRef}
      data-highlighted={isHighlighted ? "true" : undefined}
      className={cx(
        "p-5 flex flex-col justify-between gap-4 transition-colors",
        isHighlighted && "border-brand bg-brand-tint/35 ring-2 ring-brand/20",
      )}
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-canvas border border-line text-ink">
            {voucher.code}
          </span>
          <div className="flex items-center gap-1.5">
            {isHighlighted && <Tag tone="brand">Từ thông báo</Tag>}
            <Tag tone={voucher.usable ? "ok" : "default"}>
              {voucher.usable ? "Có thể dùng" : "Chưa đủ điều kiện"}
            </Tag>
          </div>
        </div>

        <p className="font-head font-bold text-ink text-lg">
          Giảm {discountLabel}
        </p>
        <p className="text-sm font-medium text-ink-2">{voucher.name}</p>

        <div className="text-xs text-muted space-y-1 pt-1">
          <p>
            Đơn tối thiểu:{" "}
            {voucher.minOrderValue > 0
              ? formatVnd(voucher.minOrderValue)
              : "Không yêu cầu"}
          </p>
          <p>Hạn dùng: {formatOrderDate(voucher.endsAt)}</p>
          {!voucher.usable && voucher.reason && (
            <p className="text-warn font-medium">
              {VOUCHER_REASON_LABELS[voucher.reason] ?? voucher.reason}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-3 border-t border-line">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => onCopyCode(voucher.code)}
          className="flex-1"
        >
          Sao chép mã
        </Button>
        <Link
          to="/cart"
          className={cx(
            buttonClasses({ variant: "primary", size: "sm" }),
            "flex-1",
          )}
        >
          Dùng ngay
        </Link>
      </div>
    </Card>
  );
}
