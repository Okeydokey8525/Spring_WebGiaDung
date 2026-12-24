export const SHOP_NAME = 'Gia Dụng Trâm Anh';

export interface ShopContact {
  /** Link `tel:` của nút Gọi shop; null khi shop chưa cho số. */
  callHref: string | null;
  /** Link mở Zalo của nút Nhắn Zalo; null khi shop chưa cho số. */
  zaloHref: string | null;
}

/** Thông tin chủ shop đã điền ở trang quản trị. Chỗ nào null thì web bỏ trống, không thay bằng số tạm. */
export interface ShopInfo {
  phone: string | null;
  zalo: string | null;
  address: string | null;
  openingHours: string | null;
  ownerName: string | null;
  taxCode: string | null;
  /** false: web chỉ giới thiệu hàng, khách gọi hoặc nhắn Zalo để mua. */
  isOrderingOpen: boolean;
}

export const contactOf = ({
  phone,
  zalo,
}: Pick<ShopInfo, 'phone' | 'zalo'>): ShopContact => ({
  callHref: phone ? `tel:${phone}` : null,
  zaloHref: zalo ? `https://zalo.me/${zalo}` : null,
});

export const hasContact = ({ callHref, zaloHref }: ShopContact) =>
  Boolean(callHref || zaloHref);

/** 0912345678 thành 0912 345 678. */
export const spacedPhone = (phone: string) =>
  phone.replace(/^(\d{4})(\d{3})(\d+)$/, '$1 $2 $3');
