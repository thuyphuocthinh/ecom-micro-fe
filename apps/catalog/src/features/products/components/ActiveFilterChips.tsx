import { Button } from "@ecom/ui";
import { Icon } from "@/components/common/Icon.tsx";

export interface ActiveFilterChipsProps {
  currentQ?: string;
  currentCategory?: string;
  activeCategoryName?: string;
  priceChipLabel?: string | null;
  currentInStock?: boolean;
  currentOnSale?: boolean;
  currentMinRating?: number;
  onRemoveQuery: () => void;
  onRemoveCategory: () => void;
  onRemovePrice: () => void;
  onRemoveInStock: () => void;
  onRemoveOnSale: () => void;
  onRemoveMinRating?: () => void;
  onClearAll?: () => void;
}

const CHIP_CLASS =
  "inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full bg-brand-tint text-brand-dark font-semibold text-[13px] hover:bg-brand-tint/70 transition-colors cursor-pointer";

export function ActiveFilterChips({
  currentQ,
  currentCategory,
  activeCategoryName,
  priceChipLabel,
  currentInStock,
  currentOnSale,
  currentMinRating,
  onRemoveQuery,
  onRemoveCategory,
  onRemovePrice,
  onRemoveInStock,
  onRemoveOnSale,
  onRemoveMinRating,
}: ActiveFilterChipsProps) {
  const hasActiveFilters = Boolean(
    currentQ?.trim() ||
    currentCategory ||
    priceChipLabel ||
    currentInStock ||
    currentOnSale ||
    currentMinRating !== undefined,
  );

  if (!hasActiveFilters) return null;

  return (
    <div
      className="flex items-center gap-2 flex-wrap"
      aria-label="Bộ lọc đang dùng"
    >
      {currentQ && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemoveQuery}
          className={CHIP_CLASS}
          aria-label={`Bỏ lọc Từ khoá: ${currentQ}`}
        >
          <span>Từ khoá: {currentQ}</span>
          <Icon name="x" size={14} />
        </Button>
      )}

      {currentCategory && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemoveCategory}
          className={CHIP_CLASS}
          aria-label={`Bỏ lọc ${activeCategoryName || "Danh mục"}`}
        >
          <span>{activeCategoryName || "Danh mục"}</span>
          <Icon name="x" size={14} />
        </Button>
      )}

      {priceChipLabel && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemovePrice}
          className={CHIP_CLASS}
          aria-label={`Bỏ lọc ${priceChipLabel}`}
        >
          <span>{priceChipLabel}</span>
          <Icon name="x" size={14} />
        </Button>
      )}

      {currentOnSale && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemoveOnSale}
          className={CHIP_CLASS}
          aria-label="Bỏ lọc Đang giảm giá"
        >
          <span>Đang giảm giá</span>
          <Icon name="x" size={14} />
        </Button>
      )}

      {currentInStock && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemoveInStock}
          className={CHIP_CLASS}
          aria-label="Bỏ lọc Chỉ sản phẩm còn hàng"
        >
          <span>Còn hàng</span>
          <Icon name="x" size={14} />
        </Button>
      )}

      {currentMinRating !== undefined && onRemoveMinRating && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemoveMinRating}
          className={CHIP_CLASS}
          aria-label={`Bỏ lọc Từ ${currentMinRating} sao trở lên`}
        >
          <span>Từ {currentMinRating}★ trở lên</span>
          <Icon name="x" size={14} />
        </Button>
      )}
    </div>
  );
}
