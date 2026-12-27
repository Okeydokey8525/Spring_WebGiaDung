import { adminRequest } from '@/features/admin/request';

export type BannerStatus = 'SHOWING' | 'COMING' | 'ENDED';
/** MAIN: banner lớn ở giữa. SIDE: banner đứng, bên trái hoặc bên phải banner lớn. */
export type BannerPlace = 'MAIN' | 'SIDE';

interface BannerBase {
  title: string;
  wideImageUrl: string;
  phoneImageUrl: string;
  /** Không có cả hai mã thì banner mở trang tất cả các món, hoặc các món đang giảm giá. */
  categoryId: number | null;
  productId: number | null;
  opensDiscounts: boolean;
  place: BannerPlace;
  startsOn: string;
  /** null: hiện tới khi gỡ. */
  endsOn: string | null;
}

export interface Banner extends BannerBase {
  id: number;
  linkName: string | null;
  status: BannerStatus;
}

export type SaveBanner = BannerBase;

export const fetchBanners = () => adminRequest<Banner[]>('/banners');

export const fetchBanner = (id: number) =>
  adminRequest<Banner>(`/banners/${id}`);

export const createBanner = (banner: SaveBanner) =>
  adminRequest<Banner>('/banners', { method: 'POST', body: banner });

export const updateBanner = (id: number, banner: SaveBanner) =>
  adminRequest<Banner>(`/banners/${id}`, { method: 'PUT', body: banner });

export const removeBanner = (id: number) =>
  adminRequest<void>(`/banners/${id}`, { method: 'DELETE' });
