import { formatVND } from '@/lib/format-currency';

/** Máy chủ hiểu câu khách gõ thế nào; xem SearchReadingResponse. */
export interface SearchReading {
  words: string;
  minPrice: number | null;
  maxPrice: number | null;
  /** Khách chỉ hỏi món đang giảm giá. */
  discounted: boolean;
  match: 'EXACT' | 'SIMILAR' | 'OTHER_PRICE' | 'SOLD_OUT' | 'NOT_DISCOUNTED';
}

function priceWords({ minPrice, maxPrice }: SearchReading): string {
  if (minPrice && maxPrice)
    return `từ ${formatVND(minPrice)} đến ${formatVND(maxPrice)}`;
  if (minPrice) return `từ ${formatVND(minPrice)} trở lên`;
  return maxPrice ? `từ ${formatVND(maxPrice)} trở xuống` : '';
}

/** Một câu nói lại cho khách biết đang xem gì; rỗng khi tìm đúng như chữ đã gõ. */
export function readingNote(reading: SearchReading | null | undefined): string {
  if (!reading) return '';
  const price = priceWords(reading);
  const goods = reading.words ? `“${reading.words}”` : 'món nào';
  const reduced = reading.discounted ? ' đang giảm giá' : '';
  switch (reading.match) {
    case 'OTHER_PRICE':
      return `Chưa có ${goods} ${price}. Đây là món cùng loại ở giá khác.`;
    case 'NOT_DISCOUNTED':
      return `Chưa có ${goods} nào đang giảm giá. Đây là món cùng loại, giá thường.`;
    case 'SOLD_OUT':
      return `Đang hết ${goods}. Gọi hoặc nhắn shop để hỏi ngày có hàng.`;
    case 'SIMILAR':
      return `Chưa có món đúng hết chữ ${goods}. Đây là những món gần nhất.`;
    default:
      if (price)
        return reduced
          ? `Chỉ lấy món đang giảm giá, ${price}.`
          : `Chỉ lấy món giá ${price}.`;
      return reduced && `Chỉ lấy món${reduced}.`;
  }
}
