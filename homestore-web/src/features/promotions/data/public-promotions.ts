import 'server-only';

import { cache } from 'react';
import type {
  PublicProductPage,
  PublicProductSummary,
} from '@/features/catalog/model/public-product';
import type { RunningPromotion } from '../model/promotion';

const apiOrigin = (
  process.env.HOMESTORE_API_ORIGIN ?? 'http://localhost:18080'
).replace(/\/+$/, '');

const GOODS_ON_HOME = 10;

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${apiOrigin}/api/v1${path}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

/** API hỏng thì web chỉ thiếu khu giảm giá. */
export const fetchRunningPromotions = async () =>
  (await getJson<RunningPromotion[]>('/promotions')) ?? [];

/**
 * Món còn hàng đang giảm, giảm nhiều nhất trước. Khung trang và trang chủ cùng gọi trong một lượt
 * tải, nên nhớ lại để chỉ hỏi máy chủ một lần.
 */
export const fetchReducedGoods = cache(
  async (): Promise<{ items: PublicProductSummary[]; total: number }> => {
    const page = await getJson<PublicProductPage>(
      `/products?discounted=true&inStock=true&sort=discount&size=${GOODS_ON_HOME}`
    );
    return { items: page?.items ?? [], total: page?.totalElements ?? 0 };
  }
);
