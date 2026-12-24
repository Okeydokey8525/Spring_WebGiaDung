import { adminRequest } from '@/features/admin/request';

export type PromotionStatus = 'RUNNING' | 'COMING' | 'ENDED';

/** Một món để giảm giá. Món không chia loại vẫn có đúng một loại. */
export interface PromotionGoods {
  productId: number;
  name: string;
  imageUrl: string | null;
  /** Số bán ra 30 ngày qua, gộp mọi loại. */
  soldLastMonth: number;
  kinds: {
    variantId: number;
    title: string;
    /** Giá thường, không phải giá của đợt giảm nào. */
    price: number;
    quantity: number;
  }[];
}

export interface Promotion {
  id: number;
  name: string;
  startsOn: string;
  endsOn: string;
  status: PromotionStatus;
  goods: PromotionGoods[];
  /** Giá trong đợt giảm, theo mã loại. */
  prices: Record<string, number>;
}

export interface SavePromotion {
  name: string;
  startsOn: string;
  endsOn: string;
  prices: { variantId: number; price: number }[];
}

export const fetchPromotions = () => adminRequest<Promotion[]>('/promotions');

export const fetchPromotion = (id: number) =>
  adminRequest<Promotion>(`/promotions/${id}`);

export const fetchSlowGoods = () =>
  adminRequest<PromotionGoods[]>('/promotions/slow-goods');

export const fetchGoodsToReduce = (
  by: { productId: number } | { categoryId: number }
) =>
  adminRequest<PromotionGoods[]>(
    `/promotions/goods?${new URLSearchParams(
      Object.entries(by).map(([key, id]) => [key, String(id)])
    )}`
  );

export const createPromotion = (promotion: SavePromotion) =>
  adminRequest<Promotion>('/promotions', { method: 'POST', body: promotion });

export const updatePromotion = (id: number, promotion: SavePromotion) =>
  adminRequest<Promotion>(`/promotions/${id}`, {
    method: 'PUT',
    body: promotion,
  });

export const removePromotion = (id: number) =>
  adminRequest<void>(`/promotions/${id}`, { method: 'DELETE' });
