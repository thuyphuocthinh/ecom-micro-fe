export interface CategorySuggestItem {
  id: string;
  name: string;
  count: number;
}

export interface ProductSuggestPreview {
  id: string;
  name: string;
  slug: string | null;
  thumbnail: string | null;
  minPrice: number | null;
}

export interface ProductSuggestResponse {
  query: string;
  categories: CategorySuggestItem[];
  products: ProductSuggestPreview[];
}
