import type { PublicVariantAttributeValue } from '@/features/catalog/model/public-product';

export interface CartItem {
  id: number;
  variantId: number;
  productId: number;
  productName: string;
  productSlug: string;
  variantTitle: string;
  sku: string;
  thumbnailUrl?: string | null;
  unitPrice: number;
  compareAtPrice?: number | null;
  quantity: number;
  lineTotal: number;
  inStock: boolean;
  maxAvailableQuantity: number;
  attributes: PublicVariantAttributeValue[];
}

export interface Cart {
  id: number | null;
  sessionToken: string;
  userId?: number | null;
  currency: string;
  itemCount: number;
  subtotal: number;
  items: CartItem[];
}

export interface AddToCartPayload {
  variantId: number;
  quantity: number;
}

export interface UpdateCartItemPayload {
  quantity: number;
}
