import { useMemo } from "react";
import { Button, Icon } from "@ecom/ui";
import type { CategoryFacet } from "@/types";

export interface CategoryFacetListProps {
  facets: CategoryFacet[];
  selectedCategoryId?: string;
  onSelectCategory: (categoryId: string | undefined) => void;
  totalCount?: number;
}

export function CategoryFacetList({
  facets,
  selectedCategoryId,
  onSelectCategory,
  totalCount,
}: CategoryFacetListProps) {
  const isAllSelected = !selectedCategoryId;

  // Sum of all category facet counts, matching the options rendered below
  const allCategoriesCount = useMemo(() => {
    if (facets.length > 0) {
      return facets.reduce((sum, f) => sum + (f.count || 0), 0);
    }
    return totalCount;
  }, [facets, totalCount]);

  return (
    <fieldset className="border-0 p-0 m-0 flex flex-col">
      <legend className="font-head font-bold text-lg text-ink mb-1.5 p-0">
        Nhóm hàng
      </legend>

      <div className="flex flex-col">
        {/* All Categories Option */}
        <Button
          type="button"
          variant="ghost"
          onClick={() => onSelectCategory(undefined)}
          className="flex items-center gap-3 min-h-[44px] px-0 w-full justify-start text-[15px] hover:text-brand transition-colors text-left font-normal hover:bg-transparent"
        >
          <span
            className={`size-5 rounded flex items-center justify-center border transition-colors ${
              isAllSelected
                ? "bg-brand border-brand text-white"
                : "border-line bg-white"
            }`}
          >
            {isAllSelected && (
              <Icon
                name="check"
                size={14}
                className="stroke-[2.5] text-white"
              />
            )}
          </span>
          <span
            className={`flex-1 text-ink transition-colors ${
              isAllSelected ? "font-semibold text-brand" : ""
            }`}
          >
            Tất cả danh mục
          </span>
          {typeof allCategoriesCount === "number" && (
            <span className="tnum text-[#5b6472] text-[13.5px]">
              {allCategoriesCount}
            </span>
          )}
        </Button>

        {/* Category Items */}
        {facets.map((facet) => {
          const isSelected = selectedCategoryId === facet.categoryId;

          return (
            <Button
              key={facet.categoryId}
              type="button"
              variant="ghost"
              onClick={() =>
                onSelectCategory(isSelected ? undefined : facet.categoryId)
              }
              className="flex items-center gap-3 min-h-[44px] px-0 w-full justify-start text-[15px] hover:text-brand transition-colors text-left font-normal hover:bg-transparent"
            >
              <span
                className={`size-5 rounded flex items-center justify-center border transition-colors ${
                  isSelected
                    ? "bg-brand border-brand text-white"
                    : "border-line bg-white"
                }`}
              >
                {isSelected && (
                  <Icon
                    name="check"
                    size={14}
                    className="stroke-[2.5] text-white"
                  />
                )}
              </span>
              <span
                className={`flex-1 text-ink transition-colors truncate pr-2 ${
                  isSelected ? "font-semibold text-brand" : ""
                }`}
              >
                {facet.name}
              </span>
              <span className="tnum text-[#5b6472] text-[13.5px] shrink-0">
                {facet.count}
              </span>
            </Button>
          );
        })}
      </div>
    </fieldset>
  );
}
