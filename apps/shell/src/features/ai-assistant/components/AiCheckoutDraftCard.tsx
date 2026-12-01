import { Link } from "react-router";
import { buttonClasses, Tag } from "@ecom/ui";
import { formatVND } from "@/features/home/utils/format.ts";
import type { AiCheckoutDraftData } from "../types/ai-chat.types.ts";

export interface AiCheckoutDraftCardProps {
  draft: AiCheckoutDraftData;
  onNavigate?: () => void;
}

export function AiCheckoutDraftCard({
  draft,
  onNavigate,
}: AiCheckoutDraftCardProps) {
  const checkoutParams = new URLSearchParams();
  if (draft.addressId) checkoutParams.set("addressId", draft.addressId);
  if (draft.voucherCode) checkoutParams.set("voucherCode", draft.voucherCode);
  const checkoutHref = checkoutParams.toString()
    ? `/checkout?${checkoutParams.toString()}`
    : "/checkout";

  return (
    <div className="mt-2.5 bg-canvas border border-line rounded-card p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-line">
        <span className="text-xs font-bold text-ink">Tóm tắt đơn dự kiến</span>
        <Tag tone="brand">Chưa đặt đơn</Tag>
      </div>

      {draft.warnings.length > 0 && (
        <div className="p-2.5 rounded-control bg-warn-tint text-warn text-xs leading-snug font-medium space-y-1">
          {draft.warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </div>
      )}

      <div className="space-y-1.5">
        {draft.items.map((item) => (
          <div
            key={item.skuId}
            className="flex items-start justify-between gap-2 text-xs"
          >
            <div className="min-w-0">
              <div className="font-semibold text-ink truncate">
                {item.productName}{" "}
                <span className="text-muted font-normal">×{item.quantity}</span>
              </div>
              {item.skuAttributes && (
                <div className="text-[11px] text-muted truncate">
                  {item.skuAttributes}
                </div>
              )}
            </div>
            <span className="font-semibold text-ink tabular-nums shrink-0">
              {formatVND(item.lineTotal)}
            </span>
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-line space-y-1 text-xs">
        <div className="flex justify-between text-ink-2">
          <span>Tạm tính</span>
          <span className="tabular-nums">{formatVND(draft.subtotal)}</span>
        </div>
        {draft.discountAmount > 0 && (
          <div className="flex justify-between text-ok">
            <span>
              Giảm giá{draft.voucherCode ? ` (${draft.voucherCode})` : ""}
            </span>
            <span className="font-semibold tabular-nums">
              -{formatVND(draft.discountAmount)}
            </span>
          </div>
        )}
        {typeof draft.shippingFee === "number" && (
          <div className="flex justify-between text-ink-2">
            <span>Phí vận chuyển</span>
            <span className="tabular-nums">{formatVND(draft.shippingFee)}</span>
          </div>
        )}
        <div className="flex justify-between text-[13.5px] font-bold text-ink pt-1.5 border-t border-dashed border-field-border">
          <span>Tổng thanh toán</span>
          <span className="text-brand tabular-nums">
            {formatVND(draft.estimatedTotal)}
          </span>
        </div>
      </div>

      <Link
        to={checkoutHref}
        onClick={onNavigate}
        className={`${buttonClasses({ variant: "primary", size: "sm" })} w-full`}
      >
        Đi tới trang Thanh toán →
      </Link>
    </div>
  );
}
