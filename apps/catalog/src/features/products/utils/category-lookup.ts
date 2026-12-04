import type { Category, CategoryFacet } from "@/types";

/** Finds a category matching by ID, slug, or case-insensitive name. */
export function findCategoryByParam(
  categories: readonly Category[],
  rawParam?: string | null,
): Category | undefined {
  const normalized = rawParam?.trim().toLowerCase();
  if (!normalized) return undefined;

  return categories.find(
    (cat) =>
      cat.id === rawParam ||
      cat.slug?.toLowerCase() === normalized ||
      cat.name.toLowerCase() === normalized,
  );
}

/** Builds a categoryId -> name lookup dictionary from categories, facets, and extra resolved entries. */
export function buildCategoryNameMap(
  categories: readonly Category[],
  facets: readonly CategoryFacet[] = [],
  extraCategories: readonly (Category | null | undefined)[] = [],
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const facet of facets) {
    map[facet.categoryId] = facet.name;
  }
  for (const cat of categories) {
    map[cat.id] = cat.name;
  }
  for (const cat of extraCategories) {
    if (cat) map[cat.id] = cat.name;
  }
  return map;
}

export function sumFacetCounts(facets: readonly CategoryFacet[]): number {
  return facets.reduce((sum, f) => sum + (f.count || 0), 0);
}
