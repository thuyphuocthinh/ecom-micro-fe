import { useState, useMemo } from "react";
import { Link } from "react-router";
import { Button } from "@ecom/ui";
import { Icon } from "@/components/common/Icon.tsx";
import {
  ProductGrid,
  ProductSortSelect,
  ProductFiltersSidebar,
  ProductFiltersDrawer,
  ActiveFilterChips,
} from "@/features/products/components";
import {
  useProductsQuery,
  useProductFacetsQuery,
  useResolvedCategory,
  useSearchFilterParams,
  useProductAddToCart,
} from "@/features/products/hooks";
import { sumFacetCounts } from "@/features/products/utils/category-lookup.ts";
import { formatProductsCountLabel } from "@/features/products/utils/product-format.ts";
import type { ProductFilterParams } from "@/types";

export function SearchPage() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const { handleAddToCart, isAdding } = useProductAddToCart();

  // URL search parameters management & state handlers
  const {
    currentQ,
    currentCategory,
    currentSort,
    facetFilters,
    hasActiveFilters,
    activeFiltersCount,
    priceChipLabel,
    currentInStock,
    currentOnSale,
    currentMinRating,
    handleCategoryChange,
    handlePriceRangeChange,
    handleInStockChange,
    handleOnSaleChange,
    handleMinRatingChange,
    handleSortChange,
    handleClearAllFilters,
    handleRemoveQuery,
  } = useSearchFilterParams();

  // TanStack Queries & shared category resolution
  const { data: facets = [] } = useProductFacetsQuery(facetFilters);
  const { resolvedCategoryId, activeCategoryName, categoryNames } =
    useResolvedCategory(currentCategory, { facets });

  const filters = useMemo<ProductFilterParams>(
    () => ({
      ...facetFilters,
      categoryId: resolvedCategoryId,
      sort: currentSort,
    }),
    [facetFilters, resolvedCategoryId, currentSort],
  );

  const {
    data: productsData,
    isLoading,
    isPlaceholderData,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useProductsQuery(filters, 12);

  // Flattened products array
  const products = useMemo(
    () => productsData?.pages.flatMap((page) => page.products) ?? [],
    [productsData],
  );

  const facetsTotalCount = useMemo(() => sumFacetCounts(facets), [facets]);

  const productsCountLabel = formatProductsCountLabel({
    metaTotal: productsData?.pages[0]?.meta?.total,
    totalCapped: productsData?.pages[0]?.meta?.totalCapped,
    facets,
    categoryId: resolvedCategoryId,
    loadedCount: products.length,
    hasNextPage,
    hasActiveFilters,
  });

  // Consolidated filter actions shared between Desktop Sidebar & Mobile Drawer
  const filterActions = useMemo(
    () => ({
      facets,
      filters,
      totalProductsCount: facetsTotalCount,
      onCategoryChange: handleCategoryChange,
      onPriceRangeChange: handlePriceRangeChange,
      onInStockChange: handleInStockChange,
      onOnSaleChange: handleOnSaleChange,
      onMinRatingChange: handleMinRatingChange,
      onClearAll: handleClearAllFilters,
    }),
    [
      facets,
      filters,
      facetsTotalCount,
      handleCategoryChange,
      handlePriceRangeChange,
      handleInStockChange,
      handleOnSaleChange,
      handleMinRatingChange,
      handleClearAllFilters,
    ],
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-10 py-8 pb-20 flex flex-col gap-6">
      {/* Breadcrumb with SPA client-side routing */}
      <nav
        aria-label="Đường dẫn"
        className="text-sm text-muted flex items-center gap-1.5"
      >
        <Link to="/" className="hover:text-ink text-muted transition-colors">
          Trang chủ
        </Link>
        <span aria-hidden="true" className="text-muted/60">
          /
        </span>
        <span aria-current="page" className="text-ink font-medium">
          Tìm kiếm
        </span>
      </nav>

      {/* Top Header & Refinement Toolbar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-3 border-b border-line/60">
        <div>
          <h1 className="font-head text-3xl sm:text-4xl font-bold text-ink tracking-tight leading-tight">
            {currentQ
              ? `Kết quả tìm kiếm cho “${currentQ}”`
              : activeCategoryName
                ? activeCategoryName
                : "Tất cả sản phẩm"}
          </h1>
          <p
            aria-live="polite"
            className="tnum text-[15px] text-muted mt-1 flex items-center min-h-[22px]"
          >
            {isLoading ? (
              <span className="inline-block h-4 w-28 bg-line/60 rounded animate-pulse" />
            ) : (
              productsCountLabel
            )}
          </p>
        </div>

        {/* Toolbar: Sort Select & Mobile Filter Toggle */}
        <div className="flex items-center gap-3">
          <ProductSortSelect
            value={currentSort}
            onChange={handleSortChange}
            hasSearchQuery={Boolean(currentQ.trim())}
          />

          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => setIsDrawerOpen(true)}
            className="lg:hidden flex items-center gap-2 min-h-[42px] rounded-control"
          >
            <Icon name="search" size={16} />
            <span>Bộ lọc</span>
            {activeFiltersCount > 0 && (
              <span className="size-5 rounded-full bg-brand text-white text-xs font-bold inline-flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Active Filter Chips */}
      <ActiveFilterChips
        currentQ={currentQ}
        currentCategory={currentCategory}
        activeCategoryName={activeCategoryName}
        priceChipLabel={priceChipLabel}
        currentInStock={currentInStock}
        currentOnSale={currentOnSale}
        currentMinRating={currentMinRating}
        onRemoveQuery={handleRemoveQuery}
        onRemoveCategory={() => handleCategoryChange(undefined)}
        onRemovePrice={() =>
          handlePriceRangeChange({
            minPrice: undefined,
            maxPrice: undefined,
          })
        }
        onRemoveInStock={() => handleInStockChange(false)}
        onRemoveOnSale={() => handleOnSaleChange(false)}
        onRemoveMinRating={() => handleMinRatingChange(undefined)}
        onClearAll={handleClearAllFilters}
      />

      {/* Main Layout: Filters Sidebar (Desktop) + Product Grid */}
      <div className="flex gap-10 items-start">
        {/* Desktop Sidebar: Sticky layout */}
        <div className="hidden lg:block sticky top-6 shrink-0">
          <ProductFiltersSidebar {...filterActions} />
        </div>

        {/* Products Content Area */}
        <div className="flex-1 min-w-0 flex flex-col gap-8">
          <ProductGrid
            products={products}
            categoryNames={categoryNames}
            isLoading={isLoading}
            isStale={isPlaceholderData}
            onAddToCart={handleAddToCart}
            isAdding={isAdding}
            onClearFilters={handleClearAllFilters}
          />

          {/* Load More Pagination */}
          {!isLoading && !isPlaceholderData && hasNextPage && (
            <div className="flex justify-center pt-4">
              <Button
                type="button"
                variant="secondary"
                size="lg"
                loading={isFetchingNextPage}
                onClick={() => fetchNextPage()}
                className="w-full sm:w-auto min-w-[220px]"
              >
                Xem thêm sản phẩm
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      <ProductFiltersDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        {...filterActions}
      />
    </div>
  );
}

export default SearchPage;
