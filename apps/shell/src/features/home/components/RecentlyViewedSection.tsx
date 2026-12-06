import { useClearRecentlyViewedHome } from "@/features/home/hooks/useClearRecentlyViewedHome.ts";
import { useRecentlyViewedHomeQuery } from "@/features/home/hooks/useRecentlyViewedHomeQuery.ts";
import type { HomeProduct } from "@/features/home/types/home.ts";
import { RecentlyViewedProductCard } from "./RecentlyViewedProductCard.tsx";

const RECENTLY_VIEWED_HOME_LIMIT = 8;

export interface RecentlyViewedSectionProps {
  onAddToCart: (product: HomeProduct) => void;
  isAdding?: (skuId: string) => boolean;
}

export function RecentlyViewedSection({
  onAddToCart,
  isAdding,
}: RecentlyViewedSectionProps) {
  const { data: products = [] } = useRecentlyViewedHomeQuery(
    RECENTLY_VIEWED_HOME_LIMIT,
  );
  const clearMutation = useClearRecentlyViewedHome();

  const visibleProducts = products.slice(0, RECENTLY_VIEWED_HOME_LIMIT);
  if (visibleProducts.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="home-recently-viewed-title"
      className="max-w-[1280px] mx-auto px-4 sm:px-10 py-8 sm:py-10"
    >
      <div className="flex justify-between items-baseline gap-4 mb-6 flex-wrap">
        <h2
          id="home-recently-viewed-title"
          className="font-head text-2xl sm:text-3xl font-bold text-ink"
        >
          Sản phẩm bạn vừa xem
        </h2>

        <button
          type="button"
          disabled={clearMutation.isPending}
          onClick={() => clearMutation.mutate()}
          className="font-medium text-sm text-muted underline underline-offset-4 hover:text-ink disabled:opacity-50 transition-colors cursor-pointer bg-transparent border-0 p-0"
        >
          Xóa lịch sử
        </button>
      </div>

      <ul className="list-none m-0 p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-5">
        {visibleProducts.map((product, index) => {
          const skuId = product.skus?.[0]?.id ?? `sku-${product.id}`;
          return (
            <RecentlyViewedProductCard
              key={product.id}
              product={product}
              index={index}
              onAddToCart={onAddToCart}
              isAdding={isAdding?.(skuId)}
            />
          );
        })}
      </ul>
    </section>
  );
}
