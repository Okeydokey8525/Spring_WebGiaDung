import 'server-only';

import type { PublicProductSummary } from '@/features/catalog/model/public-product';

const apiOrigin = (
  process.env.HOMESTORE_API_ORIGIN ?? 'http://localhost:18080'
).replace(/\/+$/, '');

/** Khớp với HomeSection ở máy chủ. */
export const HOME_SECTIONS = [
  'QUICK_CATEGORIES',
  'DISCOUNTS',
  'BEST_SELLERS',
  'NEEDS',
  'GROUPS',
  'VIEWED',
  'NEWS',
] as const;
export type HomeSection = (typeof HOME_SECTIONS)[number];

export interface HomeLayout {
  /** Các phần đang bật, từ trên xuống. */
  sections: readonly HomeSection[];
  /** Nhóm hàng có khối riêng, đã xếp thứ tự. */
  blockCategoryIds: number[];
  /** Rỗng khi chưa đủ số món được đặt. */
  soldToday: PublicProductSummary[];
  soldThisWeek: PublicProductSummary[];
  soldThisMonth: PublicProductSummary[];
}

/** API hỏng thì trang chủ vẫn đủ phần theo thứ tự gốc; phần nào thiếu dữ liệu tự ẩn. */
export async function fetchHomeLayout(): Promise<HomeLayout> {
  try {
    const response = await fetch(`${apiOrigin}/api/v1/home`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (response.ok) return (await response.json()) as HomeLayout;
  } catch {}
  return {
    sections: HOME_SECTIONS,
    blockCategoryIds: [],
    soldToday: [],
    soldThisWeek: [],
    soldThisMonth: [],
  };
}
