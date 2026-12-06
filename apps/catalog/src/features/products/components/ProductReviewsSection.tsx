import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Card, Dropdown, Icon, StarRating, Tag } from "@ecom/ui";
import type {
  ProductReviewItem,
  ProductReviewSummary,
  ReviewSortOption,
} from "@ecom/types";
import { useProductReviewsQuery } from "@/features/products/hooks/useProductReviewsQuery.ts";

const STAR_LEVELS = [5, 4, 3, 2, 1] as const;

const SORT_OPTIONS = [
  { value: "newest", label: "Mới nhất" },
  { value: "rating_desc", label: "Sao cao đến thấp" },
  { value: "rating_asc", label: "Sao thấp đến cao" },
];

function formatReviewDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function formatScore(value: number): string {
  return new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

function ReviewsSkeleton() {
  return (
    <Card className="p-6 flex flex-col gap-5 animate-pulse" aria-busy="true">
      <div className="h-6 w-48 rounded-control bg-line/70" />
      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6">
        <div className="h-28 rounded-control bg-line/60" />
        <div className="flex flex-col gap-2.5">
          <div className="h-4 w-full rounded bg-line/60" />
          <div className="h-4 w-5/6 rounded bg-line/60" />
          <div className="h-4 w-4/6 rounded bg-line/60" />
        </div>
      </div>
    </Card>
  );
}

function RatingSummaryPanel({
  summary,
  selectedRating,
  onSelectRating,
}: {
  summary: ProductReviewSummary;
  selectedRating?: number;
  onSelectRating: (rating?: number) => void;
}) {
  return (
    <Card className="p-6 grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] gap-6 items-center bg-canvas/50">
      <div className="flex flex-col items-start md:items-center gap-2 md:border-r md:border-line md:pr-6">
        <div className="flex items-baseline gap-1.5">
          <span className="font-head text-4xl font-bold text-ink tnum">
            {formatScore(summary.ratingAvg)}
          </span>
          <span className="text-muted text-sm tnum">/ 5</span>
        </div>
        <StarRating value={summary.ratingAvg} size={20} />
        <p className="text-sm text-muted tnum">
          {new Intl.NumberFormat("vi-VN").format(summary.reviewCount)} đánh giá
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {STAR_LEVELS.map((star) => {
          const count = summary.breakdown[star] ?? 0;
          const percent =
            summary.reviewCount > 0
              ? Math.round((count / summary.reviewCount) * 100)
              : 0;
          const isSelected = selectedRating === star;

          return (
            <Button
              key={star}
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onSelectRating(isSelected ? undefined : star)}
              aria-pressed={isSelected}
              className={`w-full justify-between px-2.5 min-h-8 font-normal ${
                isSelected ? "bg-warn-tint" : "hover:bg-card"
              }`}
            >
              <span className="inline-flex items-center gap-1 w-12 shrink-0 text-sm font-medium text-ink tnum">
                <span>{star}</span>
                <Icon name="star" size={14} className="text-warn fill-warn" />
              </span>
              <span className="flex-1 h-2 rounded-full bg-line/70 overflow-hidden mx-3">
                <span
                  className="block h-full rounded-full bg-warn transition-all"
                  style={{ width: `${percent}%` }}
                />
              </span>
              <span className="w-12 text-right text-xs text-muted tnum shrink-0">
                {count}
              </span>
            </Button>
          );
        })}
      </div>
    </Card>
  );
}

function ReviewCardItem({ item }: { item: ProductReviewItem }) {
  return (
    <Card className="p-5 flex flex-col gap-2.5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-ink text-[15px]">
              {item.authorName}
            </span>
            <Tag tone="ok" className="text-xs">
              <Icon name="check-circle" size={13} />
              <span>Đã mua hàng</span>
            </Tag>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <StarRating value={item.rating} size={15} />
            {item.variantLabel && (
              <span className="text-xs text-muted">{item.variantLabel}</span>
            )}
          </div>
        </div>

        <time
          dateTime={item.createdAt}
          className="text-xs text-muted tnum shrink-0"
        >
          {formatReviewDate(item.createdAt)}
        </time>
      </div>

      {item.comment && (
        <p className="text-[14.5px] text-ink-2 leading-relaxed whitespace-pre-line">
          {item.comment}
        </p>
      )}
    </Card>
  );
}

function ReviewListViewport({
  isPending,
  children,
}: {
  isPending: boolean;
  children: ReactNode;
}) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>();
  const [showPendingDim, setShowPendingDim] = useState(false);

  const [prevPending, setPrevPending] = useState(isPending);
  if (prevPending !== isPending) {
    setPrevPending(isPending);
    if (!isPending) {
      setShowPendingDim(false);
    }
  }

  useEffect(() => {
    if (!isPending) return;
    const timer = window.setTimeout(() => setShowPendingDim(true), 150);
    return () => window.clearTimeout(timer);
  }, [isPending]);

  useEffect(() => {
    const node = innerRef.current;
    if (!node) return;

    const measure = () => {
      const next = Math.ceil(node.getBoundingClientRect().height);
      if (next > 0) {
        setHeight((prev) => (prev === next ? prev : next));
      }
    };

    measure();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const isDimmed = isPending && showPendingDim;

  return (
    <div
      aria-busy={isPending || undefined}
      style={height !== undefined ? { height: `${height}px` } : undefined}
      className="overflow-hidden -mx-1.5 -my-1.5 [overflow-anchor:none] transition-[height] duration-[250ms] ease-out motion-reduce:transition-none"
    >
      <div
        ref={innerRef}
        className={`px-1.5 py-1.5 min-h-[232px] flex flex-col gap-4 transition-opacity duration-200 ease-out ${
          isDimmed ? "opacity-55 pointer-events-none" : "opacity-100"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export interface ProductReviewsSectionProps {
  productId: string;
}

export function ProductReviewsSection({
  productId,
}: ProductReviewsSectionProps) {
  const [selectedRating, setSelectedRating] = useState<number | undefined>();
  const [sort, setSort] = useState<ReviewSortOption>("newest");

  const {
    data,
    isLoading,
    isFetching,
    isPlaceholderData,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useProductReviewsQuery({
    productId,
    rating: selectedRating,
    sort,
    limit: 5,
  });

  const summary = data?.pages[0]?.summary;
  const items = data?.pages.flatMap((page) => page.items) ?? [];
  const isFilterTransitioning = isPlaceholderData && isFetching;

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="mt-14 pt-10 scroll-mt-24 border-t border-line flex flex-col gap-6"
    >
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h2
          id="reviews-heading"
          className="font-head text-2xl sm:text-[28px] font-bold text-ink"
        >
          Đánh giá sản phẩm
        </h2>
      </div>

      {isLoading ? (
        <ReviewsSkeleton />
      ) : isError ? (
        <Card className="p-6 flex flex-col items-center gap-3 text-center">
          <p className="text-[15px] text-ink-2">
            Không thể tải danh sách đánh giá lúc này.
          </p>
          <Button type="button" variant="secondary" onClick={() => refetch()}>
            <Icon name="rotate-ccw" size={16} />
            <span>Thử lại</span>
          </Button>
        </Card>
      ) : !summary || summary.reviewCount === 0 ? (
        <Card className="p-8 flex flex-col items-center gap-2 text-center bg-canvas/50">
          <Icon name="star" size={28} className="text-line" />
          <p className="font-semibold text-ink text-base">
            Chưa có đánh giá nào cho sản phẩm này
          </p>
          <p className="text-sm text-muted">
            Hãy mua hàng và chia sẻ trải nghiệm sau khi nhận sản phẩm nhé!
          </p>
        </Card>
      ) : (
        <>
          <RatingSummaryPanel
            summary={summary}
            selectedRating={selectedRating}
            onSelectRating={setSelectedRating}
          />

          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div
              className="flex items-center gap-2 flex-wrap"
              role="group"
              aria-label="Lọc đánh giá theo số sao"
            >
              <Button
                type="button"
                size="sm"
                shape="pill"
                variant={selectedRating === undefined ? "primary" : "secondary"}
                onClick={() => setSelectedRating(undefined)}
              >
                Tất cả ({summary.reviewCount})
              </Button>
              {STAR_LEVELS.map((star) => (
                <Button
                  key={star}
                  type="button"
                  size="sm"
                  shape="pill"
                  variant={selectedRating === star ? "primary" : "secondary"}
                  onClick={() =>
                    setSelectedRating(
                      selectedRating === star ? undefined : star,
                    )
                  }
                >
                  <span>{star} sao</span>
                  <span className="tnum">({summary.breakdown[star] ?? 0})</span>
                </Button>
              ))}
            </div>

            <div className="w-[180px]">
              <Dropdown
                id="review-sort"
                label={<span className="sr-only">Sắp xếp đánh giá</span>}
                value={sort}
                onChange={(val) => setSort(val as ReviewSortOption)}
                options={SORT_OPTIONS}
              />
            </div>
          </div>

          <ReviewListViewport key={productId} isPending={isFilterTransitioning}>
            {items.length === 0 ? (
              <Card
                key={`empty-${selectedRating ?? "all"}`}
                className="min-h-[200px] p-6 flex flex-col items-center justify-center gap-3 text-center"
              >
                <p className="text-[15px] text-ink-2">
                  Chưa có đánh giá {selectedRating} sao nào.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelectedRating(undefined)}
                >
                  Xem tất cả đánh giá
                </Button>
              </Card>
            ) : (
              <div className="flex flex-col gap-3.5">
                {items.map((item) => (
                  <ReviewCardItem key={item.id} item={item} />
                ))}
              </div>
            )}

            {hasNextPage && (
              <div className="flex justify-center pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  loading={isFetchingNextPage}
                  onClick={() => fetchNextPage()}
                >
                  Xem thêm đánh giá
                </Button>
              </div>
            )}
          </ReviewListViewport>
        </>
      )}
    </section>
  );
}
