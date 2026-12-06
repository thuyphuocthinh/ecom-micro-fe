import { Dropdown } from "@ecom/ui";
import type { ProductSortOption } from "@/types";

export interface ProductSortSelectProps {
  value?: ProductSortOption;
  onChange: (sort: ProductSortOption) => void;
  hasSearchQuery?: boolean;
}

const BASE_SORT_OPTIONS = [
  { value: "newest", label: "Mới nhất" },
  { value: "price_asc", label: "Giá thấp đến cao" },
  { value: "price_desc", label: "Giá cao đến thấp" },
  { value: "rating_desc", label: "Đánh giá cao nhất" },
];

export function ProductSortSelect({
  value = "newest",
  onChange,
  hasSearchQuery = false,
}: ProductSortSelectProps) {
  const options = hasSearchQuery
    ? [...BASE_SORT_OPTIONS, { value: "relevance", label: "Liên quan nhất" }]
    : BASE_SORT_OPTIONS;

  return (
    <div className="w-[180px]">
      <Dropdown
        id="product-sort"
        label={<span className="sr-only">Sắp xếp:</span>}
        value={value}
        onChange={(val) => onChange(val as ProductSortOption)}
        options={options}
      />
    </div>
  );
}
