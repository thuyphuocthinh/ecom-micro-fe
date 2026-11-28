import { Link } from "react-router";
import { buttonClasses, Tag } from "@ecom/ui";
import { formatVND } from "@/features/home/utils/format.ts";
import { productHref } from "@/utils/category-link.ts";
import type { AiProductCardData } from "../types/ai-chat.types.ts";

export interface AiProductCardProps {
  product: AiProductCardData;
}

export function AiProductCard({ product }: AiProductCardProps) {
  const href = productHref(product.slug);

  return (
    <div className="mt-2.5 bg-canvas border border-line rounded-card p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-muted">
            {product.categoryName}
          </div>
          <div className="font-semibold text-[13.5px] text-ink truncate">
            {product.name}
          </div>
        </div>
        {product.discountPercent > 0 && (
          <Tag tone="sale" className="shrink-0">
            -{product.discountPercent}%
          </Tag>
        )}
      </div>

      <div className="text-[15px] font-bold text-ink tabular-nums">
        {formatVND(product.minPrice)}
      </div>

      <div>
        <Tag tone={product.inStock ? "ok" : "warn"}>
          {product.inStock ? "Còn hàng" : "Tạm hết hàng"}
        </Tag>
      </div>

      <div className="pt-1">
        <Link
          to={href}
          className={`${buttonClasses({ variant: "primary", size: "sm" })} w-full`}
        >
          Xem chi tiết
        </Link>
      </div>
    </div>
  );
}
