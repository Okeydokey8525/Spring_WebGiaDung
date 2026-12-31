import { pictureAt } from '@/lib/picture-size';

export interface MerchantOffer {
  variantId: number;
  sku: string;
  slug: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  brand: string | null;
  price: number;
  currency: string;
  inStock: boolean;
}

export function inspectOffer(offer: MerchantOffer, origin: string) {
  const issues: string[] = [];
  let picture: URL | null = null;
  if (offer.imageUrl) {
    try {
      const url = new URL(pictureAt(offer.imageUrl, 1200), origin);
      if (url.protocol === 'https:' || url.protocol === 'http:') picture = url;
    } catch {
      // Báo lỗi tại dòng hàng để chủ shop đổi ảnh.
    }
  }
  const title = Array.from(offer.title.trim()).slice(0, 150).join('');
  const description = Array.from((offer.description ?? '').replace(/<\/?[a-z][^>]*>/gi, ' ').replace(/\s+/g, ' ').trim())
    .slice(0, 5000).join('');
  if (!picture) issues.push('Thiếu ảnh hoặc đường dẫn ảnh không hợp lệ');
  if (!title) issues.push('Thiếu tên');
  if (!description) issues.push('Thiếu mô tả');
  if (offer.price <= 0 || !/^[A-Z]{3}$/.test(offer.currency)) issues.push('Thiếu giá hợp lệ');
  return { title, description, picture, issues };
}
