import { useEffect, useMemo, type ReactNode } from "react";
import { Button, Checkbox, Icon } from "@ecom/ui";
import { CategoryFacetList } from "./CategoryFacetList.tsx";
import { PriceRangeFilter } from "./PriceRangeFilter.tsx";
import {
  ProductFiltersContext,
  useProductFilters,
  type ProductFiltersContextValue,
} from "./ProductFiltersContext.tsx";

export type { ProductFiltersContextValue };

export interface ProductFiltersProps extends ProductFiltersContextValue {
  className?: string;
  children: ReactNode;
}

export function ProductFilters({
  children,
  className = "",
  ...values
}: ProductFiltersProps) {
  const contextValue = useMemo(
    () => ({
      facets: values.facets,
      filters: values.filters,
      totalProductsCount: values.totalProductsCount,
      onCategoryChange: values.onCategoryChange,
      onPriceRangeChange: values.onPriceRangeChange,
      onInStockChange: values.onInStockChange,
      onOnSaleChange: values.onOnSaleChange,
      onMinRatingChange: values.onMinRatingChange,
      onClearAll: values.onClearAll,
    }),
    [
      values.facets,
      values.filters,
      values.totalProductsCount,
      values.onCategoryChange,
      values.onPriceRangeChange,
      values.onInStockChange,
      values.onOnSaleChange,
      values.onMinRatingChange,
      values.onClearAll,
    ],
  );

  return (
    <ProductFiltersContext.Provider value={contextValue}>
      <aside
        aria-label="Bộ lọc"
        className={`w-full lg:w-[260px] shrink-0 flex flex-col gap-6 ${className}`}
      >
        {children}
      </aside>
    </ProductFiltersContext.Provider>
  );
}

// Subcomponent: Categories
function ProductFiltersCategories() {
  const { facets, filters, onCategoryChange, totalProductsCount } =
    useProductFilters();
  return (
    <CategoryFacetList
      facets={facets}
      selectedCategoryId={filters.categoryId}
      onSelectCategory={onCategoryChange}
      totalCount={totalProductsCount}
    />
  );
}

// Subcomponent: Price Range
function ProductFiltersPriceRange() {
  const { filters, onPriceRangeChange } = useProductFilters();
  return (
    <PriceRangeFilter
      minPrice={filters.minPrice}
      maxPrice={filters.maxPrice}
      onApply={onPriceRangeChange}
      onClear={() =>
        onPriceRangeChange({ minPrice: undefined, maxPrice: undefined })
      }
    />
  );
}

// Subcomponent: Status (InStock, OnSale & MinRating)
function ProductFiltersStatus() {
  const { filters, onInStockChange, onOnSaleChange, onMinRatingChange } =
    useProductFilters();
  return (
    <fieldset className="border-0 p-0 m-0 flex flex-col gap-2.5">
      <legend className="font-head font-bold text-lg text-ink mb-1.5 p-0">
        Tình trạng
      </legend>
      <Checkbox
        label="Chỉ sản phẩm còn hàng"
        checked={filters.inStock === true || filters.inStock === "true"}
        onChange={(e) => onInStockChange(e.target.checked)}
      />
      <Checkbox
        label="Đang giảm giá"
        checked={filters.onSale === true || filters.onSale === "true"}
        onChange={(e) => onOnSaleChange(e.target.checked)}
      />
      {onMinRatingChange && (
        <Checkbox
          label="Từ 4 sao trở lên"
          checked={(filters.minRating ?? 0) >= 4}
          onChange={(e) => onMinRatingChange(e.target.checked ? 4 : undefined)}
        />
      )}
    </fieldset>
  );
}

// Subcomponent: Reset
function ProductFiltersReset() {
  const { filters, onClearAll } = useProductFilters();
  const hasActiveFilters = Boolean(
    filters.categoryId ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined ||
    filters.inStock === true ||
    filters.inStock === "true" ||
    filters.onSale === true ||
    filters.onSale === "true" ||
    filters.minRating !== undefined,
  );
  if (!hasActiveFilters) return null;

  return (
    <div className="pt-2">
      <Button
        type="button"
        variant="secondary"
        size="md"
        onClick={onClearAll}
        className="w-full justify-center"
      >
        Đặt lại bộ lọc
      </Button>
    </div>
  );
}

// Subcomponent: Mobile Drawer
function ProductFiltersDrawer({
  isOpen,
  onClose,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!isOpen) return;

    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bộ lọc tìm kiếm"
      className="fixed inset-0 z-50 flex justify-end lg:hidden"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer content */}
      <div className="relative bg-white w-full max-w-[420px] h-full flex flex-col shadow-2xl z-10 animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-line">
          <h2 className="font-head text-lg font-bold text-ink">
            Bộ lọc tìm kiếm
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Đóng bộ lọc"
            className="size-9 min-h-0 p-0 rounded-full text-muted hover:text-ink hover:bg-canvas inline-flex items-center justify-center cursor-pointer"
          >
            <Icon name="x-circle" size={20} />
          </Button>
        </div>

        {/* Scrollable Filters Body */}
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-6">
          {children}
        </div>

        {/* Footer Apply Button */}
        <div className="p-4 px-6 border-t border-line bg-white flex gap-3">
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={onClose}
            className="flex-1 justify-center"
          >
            Áp dụng bộ lọc
          </Button>
        </div>
      </div>
    </div>
  );
}

ProductFilters.Categories = ProductFiltersCategories;
ProductFilters.PriceRange = ProductFiltersPriceRange;
ProductFilters.Status = ProductFiltersStatus;
ProductFilters.Reset = ProductFiltersReset;
ProductFilters.Drawer = ProductFiltersDrawer;
