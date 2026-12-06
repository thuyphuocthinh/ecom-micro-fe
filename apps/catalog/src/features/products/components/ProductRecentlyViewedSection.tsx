import type { Product } from "@/types";
import { ProductCard } from "./ProductCard.tsx";

export interface ProductRecentlyViewedSectionProps {
  products: Product[];
  onClear?: () => void;
  isClearing?: boolean;
  limit?: number;
}

export function ProductRecentlyViewedSection({
  products,
  onClear,
  isClearing = false,
  limit = 8,
}: ProductRecentlyViewedSectionProps) {
  const visibleProducts = products.slice(0, limit);
  if (visibleProducts.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="recently-viewed-title"
      className="mt-16 pt-12 border-t border-line"
    >
      <div className="flex justify-between items-baseline gap-4 mb-6 flex-wrap">
        <h2
          id="recently-viewed-title"
          className="font-head text-[26px] sm:text-[28px] font-bold text-ink tracking-tight"
        >
          Sản phẩm bạn vừa xem
        </h2>
        {onClear ? (
          <button
            type="button"
            disabled={isClearing}
            onClick={onClear}
            className="text-muted hover:text-ink disabled:opacity-50 font-medium text-[14px] underline underline-offset-4 transition-colors cursor-pointer bg-transparent border-0 p-0"
          >
            Xóa lịch sử
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        {visibleProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
