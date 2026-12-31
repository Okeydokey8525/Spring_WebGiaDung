export const SHOP_NAME = 'Gia Dụng Trâm Ank';

export interface ShopFooter {
  tagline: string | null;
  supportEmail: string | null;
  facebookUrl: string | null;
  exploreTitle: string | null;
  helpTitle: string | null;
  contactTitle: string | null;
  links: { label: string; url: string }[];
}

export interface ShopContact {
  /** Link `tel:` của nút Gọi shop; null khi shop chưa cho số. */
  callHref: string | null;
  /** Link mở Zalo của nút Nhắn Zalo; null khi shop chưa cho số. */
  zaloHref: string | null;
  /** Link mở khung nhắn tin với trang Facebook của shop. */
  messengerHref: string | null;
}

/** Thông tin chủ shop đã điền ở trang quản trị. Chỗ nào null thì web bỏ trống, không thay bằng số tạm. */
export interface ShopInfo {
  footer?: ShopFooter | null;
  phone: string | null;
  zalo: string | null;
  messengerUrl: string | null;
  address: string | null;
  openingHours: string | null;
  ownerName: string | null;
  taxCode: string | null;
  /** Những điều shop cam kết, mỗi phần tử một dòng; rỗng thì trang món ẩn khối này. */
  promises: string[];
  /** false: web chỉ giới thiệu hàng, khách gọi hoặc nhắn Zalo để mua. */
  isOrderingOpen: boolean;
}

export const contactOf = ({
  phone,
  zalo,
  messengerUrl,
}: Pick<ShopInfo, 'phone' | 'zalo' | 'messengerUrl'>): ShopContact => ({
  callHref: phone ? `tel:${phone}` : null,
  zaloHref: zalo ? `https://zalo.me/${zalo}` : null,
  messengerHref: messengerUrl,
});

export const hasContact = ({ callHref, zaloHref }: ShopContact) =>
  Boolean(callHref || zaloHref);

/** 0912345678 thành 0912 345 678. */
export const spacedPhone = (phone: string) =>
  phone.replace(/^(\d{4})(\d{3})(\d+)$/, '$1 $2 $3');
