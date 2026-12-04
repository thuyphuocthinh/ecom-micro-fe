import { describe, it, expect } from "vitest";
import {
  findCategoryByParam,
  buildCategoryNameMap,
  sumFacetCounts,
} from "./category-lookup.ts";
import type { Category, CategoryFacet } from "@/types";

const rootCategories: Category[] = [
  { id: "cat-elec", name: "Điện tử", slug: "dien-tu", parentId: null },
  { id: "cat-fashion", name: "Thời trang", slug: "thoi-trang", parentId: null },
];

const facets: CategoryFacet[] = [
  { categoryId: "cat-elec", name: "Điện tử (Facet)", count: 20 },
  { categoryId: "cat-books", name: "Sách", count: 15 },
];

describe("category-lookup utilities", () => {
  describe("findCategoryByParam", () => {
    it("matches by exact id, slug, or case-insensitive name", () => {
      expect(findCategoryByParam(rootCategories, "cat-elec")?.id).toBe(
        "cat-elec",
      );
      expect(findCategoryByParam(rootCategories, "DIEN-TU")?.id).toBe(
        "cat-elec",
      );
      expect(findCategoryByParam(rootCategories, "  thời trang ")?.id).toBe(
        "cat-fashion",
      );
    });

    it("returns undefined for empty, whitespace-only, or unknown values", () => {
      expect(findCategoryByParam(rootCategories, undefined)).toBeUndefined();
      expect(findCategoryByParam(rootCategories, null)).toBeUndefined();
      expect(findCategoryByParam(rootCategories, "   ")).toBeUndefined();
      expect(
        findCategoryByParam(rootCategories, "non-existent"),
      ).toBeUndefined();
    });
  });

  describe("buildCategoryNameMap", () => {
    it("merges facets, categories, and extra categories with expected precedence", () => {
      const childCategory: Category = {
        id: "cat-phones",
        name: "Điện thoại",
        parentId: "cat-elec",
      };

      const map = buildCategoryNameMap(rootCategories, facets, [
        null,
        undefined,
        childCategory,
      ]);

      expect(map).toEqual({
        "cat-elec": "Điện tử", // category overrides facet label
        "cat-fashion": "Thời trang",
        "cat-books": "Sách", // populated from facet fallback
        "cat-phones": "Điện thoại", // added from resolved extra category
      });
    });
  });

  describe("sumFacetCounts", () => {
    it("sums facet counts and returns 0 when empty", () => {
      expect(sumFacetCounts(facets)).toBe(35);
      expect(sumFacetCounts([])).toBe(0);
    });
  });
});
