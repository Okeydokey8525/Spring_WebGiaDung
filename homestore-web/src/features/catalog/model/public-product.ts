import type { SearchReading } from './search-reading';

export interface PublicCategory {
  id: number;
  name: string;
  slug: string;
}

export interface PublicCategoryTreeItem {
  id: number;
  name: string;
  slug: string;
  /** Câu giới thiệu trên banner của khối nhóm hàng. */
  description: string | null;
  /** Ảnh shop chọn; chưa chọn thì là ảnh món mới nhất trong nhóm. */
  imageUrl: string | null;
  bannerUrl: string | null;
  bannerPhoneUrl: string | null;
  /** Số món đang bán, tính cả danh mục con. */
  productCount: number;
  children?: PublicCategoryTreeItem[];
}

export interface PublicBrand {
  id: number;
  name: string;
  slug: string;
}

export interface PublicMedia {
  id: number;
  variantId?: number | null;
  url: string;
  altText?: string | null;
  mediaType: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface PublicProductPriceRange {
  minPrice: number;
  maxPrice: number;
  minCompareAtPrice?: number | null;
  maxCompareAtPrice?: number | null;
  /** Mức giảm lớn nhất trong các loại; 0 là không giảm. */
  discountPercent: number;
  /** Ngày cuối của giá đang giảm; null là giảm không hẹn ngày. */
  discountEndsOn: string | null;
  currency: string;
}

export interface PublicVariantAttributeValue {
  productAttributeId: number;
  attributeValueId: number;
  attributeName: string;
  attributeSlug: string;
  attributeValue: string;
  attributeValueSlug: string;
}

export interface PublicProductVariant {
  id: number;
  sku: string;
  barcode?: string | null;
  title: string;
  price: number;
  compareAtPrice?: number | null;
  discountPercent: number;
  discountEndsOn: string | null;
  currency: string;
  inStock: boolean;
  availableQuantity: number;
  attributes: PublicVariantAttributeValue[];
}

export interface PublicProductAttributeValue {
  id: number;
  value: string;
  slug: string;
}

export interface PublicProductAttribute {
  id: number;
  name: string;
  slug: string;
  values: PublicProductAttributeValue[];
}

export interface PublicProductSummary {
  id: number;
  category: PublicCategory;
  brand: PublicBrand | null;
  name: string;
  slug: string;
  shortDescription: string | null;
  thumbnail?: PublicMedia | null;
  priceRange?: PublicProductPriceRange | null;
  inStock?: boolean;
  hasVariants?: boolean;
  /** Các loại khớp bộ lọc, loại ưu tiên đặt đầu danh sách. */
  matchingVariantIds?: number[];
}

export interface PublicProductDetail {
  id: number;
  category: PublicCategory;
  brand: PublicBrand | null;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  attributes: PublicProductAttribute[];
  media?: PublicMedia[];
  variants?: PublicProductVariant[];
  priceRange?: PublicProductPriceRange | null;
  inStock?: boolean;
  weightGrams?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
}

export interface PublicFacetValue {
  attributeId: number;
  attributeName: string;
  valueId: number;
  value: string;
  count: number;
}

export interface PublicProductPage {
  facets?: PublicFacetValue[];
  items: PublicProductSummary[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  /** Không có khi khách không gõ gì. */
  reading?: SearchReading | null;
}
