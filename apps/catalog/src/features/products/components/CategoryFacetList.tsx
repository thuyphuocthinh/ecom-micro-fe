import { useMemo } from "react";
import { Checkbox } from "@ecom/ui";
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
    <fieldset className="border-0 p-0 m-0 flex flex-col gap-1">
      <legend className="font-head font-bold text-lg text-ink mb-1.5 p-0">
        Nhóm hàng
      </legend>

      <div className="flex flex-col">
        {/* All Categories Option */}
        <div className="flex items-center justify-between min-h-[40px] py-1">
          <Checkbox
            id="cat-facet-all"
            label="Tất cả danh mục"
            checked={isAllSelected}
            onChange={() => onSelectCategory(undefined)}
            className="flex-1"
          />
          {typeof allCategoriesCount === "number" && (
            <span className="tnum text-[#5b6472] text-[13.5px] shrink-0 pl-2">
              {allCategoriesCount}
            </span>
          )}
        </div>

        {/* Category Items */}
        {facets.map((facet) => {
          const isSelected = selectedCategoryId === facet.categoryId;

          return (
            <div
              key={facet.categoryId}
              className="flex items-center justify-between min-h-[40px] py-1"
            >
              <Checkbox
                id={`cat-facet-${facet.categoryId}`}
                label={
                  <span className="truncate pr-2 block">{facet.name}</span>
                }
                checked={isSelected}
                onChange={() =>
                  onSelectCategory(isSelected ? undefined : facet.categoryId)
                }
                className="flex-1 min-w-0"
              />
              <span className="tnum text-[#5b6472] text-[13.5px] shrink-0 pl-2">
                {facet.count}
              </span>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
