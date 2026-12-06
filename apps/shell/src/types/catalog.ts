export interface ApiProduct {
  id: string;
  categoryId?: string;
  name: string;
  description?: string | null;
  thumbnail?: string | null;
  minPrice: number | null;
  onSale: boolean;
  discountPercent?: number;
  inStock?: boolean;
  skus?: Array<{
    id: string;
    price: number;
    /** The price before the discount, shown crossed out. */
    compareAtPrice?: number | null;
  }>;
}

export interface ApiCategory {
  id: string;
  name: string;
  description?: string | null;
}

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
