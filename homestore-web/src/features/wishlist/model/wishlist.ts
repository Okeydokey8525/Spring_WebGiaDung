export interface WishlistItem {
  id: number | string;
  slug: string;
  name: string;
  thumbnailUrl?: string | null;
  price?: number | null;
  priceRange?: {
    minPrice: number;
    maxPrice: number;
  } | null;
  inStock?: boolean;
  categoryName?: string | null;
}
