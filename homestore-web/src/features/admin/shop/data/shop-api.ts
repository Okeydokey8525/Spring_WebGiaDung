import { adminRequest } from '@/features/admin/request';

/** Chữ trống được máy chủ lưu thành null, và khách sẽ không thấy dòng đó. */
export interface SaveShop {
  phone: string | null;
  zalo: string | null;
  /** Dán link trang Facebook, máy chủ đổi thành link mở khung nhắn tin. */
  messengerUrl: string | null;
  address: string | null;
  openingHours: string | null;
  ownerName: string | null;
  taxCode: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountName: string | null;
  transferQrUrl: string | null;
  /** Mỗi phần tử một dòng, hiện ở mọi trang món. */
  promises: string[];
}

export interface ShopSettings extends SaveShop {
  isOrderingOpen: boolean;
}

export const fetchShopSettings = () => adminRequest<ShopSettings>('/shop');

export const saveShopSettings = (shop: SaveShop) =>
  adminRequest<ShopSettings>('/shop', { method: 'PUT', body: shop });

export const switchOrdering = (isOpen: boolean) =>
  adminRequest<ShopSettings>('/shop/ordering', {
    method: 'PUT',
    body: { isOpen },
  });
