import 'server-only';

import { cache } from 'react';
import { contactOf, type ShopContact, type ShopInfo } from '@/lib/config/shop';

const apiOrigin = (
  process.env.HOMESTORE_API_ORIGIN ?? 'http://localhost:18080'
).replace(/\/+$/, '');

/**
 * API hỏng thì coi như chưa có số nào nhưng vẫn để giỏ hàng: máy chủ mới là nơi chặn đơn,
 * còn ẩn giỏ vì mạng chớp một cái thì khách đang mua tưởng mất hàng đã chọn.
 */
const UNKNOWN: ShopInfo = {
  phone: null,
  zalo: null,
  messengerUrl: null,
  address: null,
  openingHours: null,
  ownerName: null,
  taxCode: null,
  promises: [],
  isOrderingOpen: true,
};

/** Khung trang và nội dung trang cùng cần, nên mỗi lượt xem chỉ hỏi API một lần. */
export const fetchShop = cache(async (): Promise<ShopInfo> => {
  try {
    const response = await fetch(`${apiOrigin}/api/v1/shop`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    return response.ok ? ((await response.json()) as ShopInfo) : UNKNOWN;
  } catch {
    return UNKNOWN;
  }
});

export const fetchShopContact = async (): Promise<ShopContact> =>
  contactOf(await fetchShop());
