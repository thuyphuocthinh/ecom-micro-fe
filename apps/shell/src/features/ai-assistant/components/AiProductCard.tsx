import { Link } from "react-router";
import { buttonClasses, Icon, Image, Tag } from "@ecom/ui";
import { formatVND } from "@/features/home/utils/format.ts";
import { prefetchOnIntent } from "@/libs/remote-loaders.ts";
import { productHref } from "@/utils/category-link.ts";
import type { AiProductCardData } from "../types/ai-chat.types.ts";

export interface AiProductCardProps {
  product: AiProductCardData;
  onNavigate?: () => void;
}

export function AiProductCard({ product, onNavigate }: AiProductCardProps) {
  const href = productHref(product.slug);

  return (
    <div className="mt-2.5 bg-canvas border border-line rounded-card p-3 space-y-2">
      <div className="flex items-start gap-2.5">
        <Image
          src={product.thumbnailUrl}
          alt={product.name}
          className="size-16 rounded-control object-cover border border-line shrink-0 bg-card"
          fallback={
            <div className="size-16 rounded-control border border-line bg-card flex items-center justify-center shrink-0 text-muted">
              <Icon name="package" size={20} />
            </div>
          }
        />
        <div className="flex-1 min-w-0 flex items-start justify-between gap-2">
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
          {...prefetchOnIntent(href)}
          onClick={onNavigate}
          className={`${buttonClasses({ variant: "primary", size: "sm" })} w-full`}
        >
          Xem chi tiết
        </Link>
      </div>
    </div>
  );
}
