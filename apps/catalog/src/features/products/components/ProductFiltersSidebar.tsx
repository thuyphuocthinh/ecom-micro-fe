import { ProductFilters, type ProductFiltersProps } from "./ProductFilters.tsx";

export type ProductFiltersSidebarProps = Omit<ProductFiltersProps, "children">;

export function ProductFiltersSidebar(props: ProductFiltersSidebarProps) {
  return (
    <ProductFilters {...props}>
      <ProductFilters.Categories />
      <div className="h-px bg-line/60" />
      <ProductFilters.PriceRange />
      <div className="h-px bg-line/60" />
      <ProductFilters.Status />
      <ProductFilters.Reset />
    </ProductFilters>
  );
}
