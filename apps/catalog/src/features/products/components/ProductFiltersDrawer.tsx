import { ProductFilters, type ProductFiltersProps } from "./ProductFilters.tsx";

export interface ProductFiltersDrawerProps extends Omit<
  ProductFiltersProps,
  "children"
> {
  isOpen: boolean;
  onClose: () => void;
}

export function ProductFiltersDrawer({
  isOpen,
  onClose,
  ...props
}: ProductFiltersDrawerProps) {
  return (
    <ProductFilters {...props}>
      <ProductFilters.Drawer isOpen={isOpen} onClose={onClose}>
        <ProductFilters.Categories />
        <div className="h-px bg-line/60" />
        <ProductFilters.PriceRange />
        <div className="h-px bg-line/60" />
        <ProductFilters.Status />
        <ProductFilters.Reset />
      </ProductFilters.Drawer>
    </ProductFilters>
  );
}
