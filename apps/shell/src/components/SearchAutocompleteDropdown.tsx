import { memo } from "react";
import { Image } from "@ecom/ui";
import { Icon } from "@/components/common/Icon.tsx";
import type {
  CategorySuggestItem,
  ProductSuggestPreview,
} from "@/features/search/types.ts";

export interface SearchAutocompleteDropdownProps {
  categories: CategorySuggestItem[];
  products: ProductSuggestPreview[];
  highlightedIndex: number;
  onSelectCategory: (category: CategorySuggestItem) => void;
  onSelectProduct: (product: ProductSuggestPreview) => void;
  onHoverItem: (index: number) => void;
  searchQuery?: string;
  isLoading?: boolean;
}

function formatPrice(price: number | null): string {
  if (price === null || price === undefined) return "";
  return `từ ${new Intl.NumberFormat("vi-VN").format(price)} ₫`;
}

export const SearchAutocompleteDropdown = memo(
  function SearchAutocompleteDropdown({
    categories,
    products,
    highlightedIndex,
    onSelectCategory,
    onSelectProduct,
    onHoverItem,
    searchQuery = "",
    isLoading = false,
  }: SearchAutocompleteDropdownProps) {
    const hasCategories = categories.length > 0;
    const hasProducts = products.length > 0;

    if (!hasCategories && !hasProducts) {
      return (
        <div
          role="listbox"
          id="search-autocomplete-listbox"
          aria-label="Gợi ý tìm kiếm"
          className="absolute top-full left-0 right-0 mt-1.5 z-50 bg-white border border-line rounded-control shadow-xl overflow-hidden divide-y divide-line text-ink"
        >
          {isLoading ? (
            <div className="py-6 px-4 text-center text-sm text-muted">
              Đang tìm gợi ý...
            </div>
          ) : (
            <div className="py-6 px-4 text-center select-none">
              <Icon
                name="search"
                size={24}
                className="mx-auto mb-2 text-muted opacity-40"
              />
              <p className="text-sm font-medium text-ink">
                Không tìm thấy gợi ý phù hợp
              </p>
              <p className="text-xs text-muted mt-1">
                Nhấn{" "}
                <kbd className="px-1.5 py-0.5 bg-slate-100 border border-line rounded text-[11px] font-mono">
                  Enter
                </kbd>{" "}
                để tìm kiếm tất cả kết quả cho &ldquo;{searchQuery}&rdquo;
              </p>
            </div>
          )}
        </div>
      );
    }

    return (
      <div
        role="listbox"
        id="search-autocomplete-listbox"
        aria-label="Gợi ý tìm kiếm"
        className="absolute top-full left-0 right-0 mt-1.5 z-50 bg-white border border-line rounded-control shadow-xl overflow-hidden divide-y divide-line text-ink"
      >
        {/* Category suggestions */}
        {hasCategories && (
          <div className="py-2">
            <div className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted select-none">
              Khám phá theo danh mục
            </div>
            <ul>
              {categories.map((cat, idx) => {
                const isSelected = highlightedIndex === idx;
                return (
                  <li
                    key={cat.id || cat.name}
                    role="option"
                    id={`suggest-cat-${idx}`}
                    aria-selected={isSelected}
                    onMouseEnter={() => onHoverItem(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onSelectCategory(cat);
                    }}
                    className={`px-3 py-2 flex items-center justify-between text-sm cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-slate-100 text-brand"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Icon
                        name="package"
                        size={16}
                        className={`size-4 shrink-0 ${
                          isSelected ? "text-brand" : "text-muted"
                        }`}
                      />
                      <span className="font-medium truncate">{cat.name}</span>
                    </div>
                    <span className="text-xs text-muted ml-2 shrink-0">
                      ({cat.count})
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Product preview items */}
        {hasProducts && (
          <div className="py-2">
            <div className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted select-none">
              Sản phẩm gợi ý
            </div>
            <ul>
              {products.map((prod, idx) => {
                const itemIndex = categories.length + idx;
                const isSelected = highlightedIndex === itemIndex;
                const priceFormatted = formatPrice(prod.minPrice);

                return (
                  <li
                    key={prod.id}
                    role="option"
                    id={`suggest-prod-${idx}`}
                    aria-selected={isSelected}
                    onMouseEnter={() => onHoverItem(itemIndex)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onSelectProduct(prod);
                    }}
                    className={`px-3 py-2 flex items-center gap-3 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-slate-100 text-brand"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="size-10 rounded border border-line overflow-hidden bg-slate-50 shrink-0 flex items-center justify-center">
                      {prod.thumbnail ? (
                        <Image
                          src={prod.thumbnail}
                          alt={prod.name}
                          className="size-full object-cover"
                        />
                      ) : (
                        <Icon
                          name="package"
                          size={20}
                          className="size-5 text-muted"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium line-clamp-1 truncate">
                        {prod.name}
                      </div>
                      {priceFormatted && (
                        <div className="text-xs tnum font-semibold text-brand">
                          {priceFormatted}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    );
  },
);
