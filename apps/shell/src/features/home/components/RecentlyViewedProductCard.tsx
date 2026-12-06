import { Link } from "react-router";
import { Button, Image, Tag } from "@ecom/ui";
import { mapApiProductToHomeProduct } from "@/features/home/hooks/useHomeCatalog.ts";
import type { HomeProduct } from "@/features/home/types/home.ts";
import {
  calculateDiscountPercent,
  formatVND,
} from "@/features/home/utils/format.ts";
import { prefetchOnIntent } from "@/libs/remote-loaders.ts";
import type { ApiProduct } from "@/types";
import { productHref } from "@/utils/category-link.ts";

export interface RecentlyViewedProductCardProps {
  product: ApiProduct;
  index: number;
  onAddToCart: (product: HomeProduct) => void;
  isAdding?: boolean;
}

export function RecentlyViewedProductCard({
  product,
  index,
  onAddToCart,
  isAdding = false,
}: RecentlyViewedProductCardProps) {
  const homeProduct = mapApiProductToHomeProduct(product, index);
  const discountLabel = calculateDiscountPercent(
    homeProduct.price,
    homeProduct.oldPrice,
  );
  const isOutOfStock = product.inStock === false;
  const href = productHref(product.id);

  return (
    <li className="flex flex-col gap-3 group">
      <Link
        to={href}
        {...prefetchOnIntent(href)}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-2xl"
      >
        <div className="relative aspect-square rounded-[18px] overflow-hidden bg-canvas-sunken border border-line/40 transition-transform duration-200 group-hover:-translate-y-1">
          <Image
            src={product.thumbnail || undefined}
            alt={product.name}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />

          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
            {discountLabel ? <Tag tone="sale">{discountLabel}</Tag> : <span />}
            {isOutOfStock && (
              <Tag tone="default" className="bg-white/95">
                Hết hàng
              </Tag>
            )}
          </div>
        </div>

        <h3 className="font-sans text-[15.5px] font-semibold text-ink line-clamp-2 mt-3 leading-snug group-hover:text-brand transition-colors">
          {product.name}
        </h3>
      </Link>

      <div className="flex items-baseline gap-2 flex-wrap">
        <span className="font-bold text-[17px] text-ink tabular-nums">
          {formatVND(homeProduct.price)}
        </span>
        {Boolean(homeProduct.oldPrice) && (
          <s className="text-[13.5px] text-muted tabular-nums">
            {formatVND(homeProduct.oldPrice!)}
          </s>
        )}
      </div>

      <Button
        variant="secondary"
        size="md"
        className="w-full mt-auto"
        loading={isAdding}
        disabled={isOutOfStock}
        onClick={() => onAddToCart(homeProduct)}
        aria-label={`Thêm vào giỏ: ${product.name}`}
      >
        {isOutOfStock ? "Hết hàng" : "Thêm vào giỏ"}
      </Button>
    </li>
  );
}
