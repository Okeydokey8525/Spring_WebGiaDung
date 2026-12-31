import { adminRequest } from '@/features/admin/request';
import type { ShopFooter } from '@/lib/config/shop';

/** Chữ trống được máy chủ lưu thành null, và khách sẽ không thấy dòng đó. */
export interface SaveShop {
  footer?: ShopFooter | null;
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

export const saveShopSettings = (shop: SaveShop & { paymentPassword?: string }) =>
  adminRequest<ShopSettings>('/shop', { method: 'PUT', body: shop });

export const uploadTransferQr = (file: File) => {
  const form = new FormData();
  form.set('file', file);
  return adminRequest<{ url: string }>('/shop/transfer-image', { method: 'POST', body: form });
};

export const switchOrdering = (isOpen: boolean) =>
  adminRequest<ShopSettings>('/shop/ordering', {
    method: 'PUT',
    body: { isOpen },
  });
