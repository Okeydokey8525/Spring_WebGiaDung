import type { PublicProductPriceRange } from '@/features/catalog/model/public-product';

export function formatVND(amount?: number | null): string {
  if (amount === undefined || amount === null) {
    return 'Liên hệ';
  }
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatVNDRange(minPrice: number, maxPrice: number): string {
  if (minPrice === maxPrice) {
    return formatVND(minPrice);
  }
  return `${formatVND(minPrice)} – ${formatVND(maxPrice)}`;
}

/** Giá trên thẻ món: "Từ ..." khi các loại khác giá nhau. */
export function formatStartingPrice(
  priceRange?: PublicProductPriceRange | null
): string {
  if (!priceRange || priceRange.maxPrice === 0) return 'Liên hệ';
  return priceRange.minPrice === priceRange.maxPrice
    ? formatVND(priceRange.minPrice)
    : `Từ ${formatVND(priceRange.minPrice)}`;
}

export function formatPriceRange(
  priceRange?: PublicProductPriceRange | null
): string {
  if (!priceRange || (priceRange.minPrice === 0 && priceRange.maxPrice === 0)) {
    return 'Liên hệ';
  }

  return formatVNDRange(priceRange.minPrice, priceRange.maxPrice);
}
