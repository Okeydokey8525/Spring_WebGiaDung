export const SHOP_NAME = 'Gia Dụng Trâm Anh';

export interface ShopContact {
  /** Link `tel:` của nút Gọi shop; null khi shop chưa cho số. */
  callHref: string | null;
  /** Link mở Zalo của nút Nhắn Zalo; null khi shop chưa cho số. */
  zaloHref: string | null;
}

function toDigits(value: string | undefined): string | null {
  const digits = (value ?? '').replace(/\D/g, '');
  return digits.length >= 9 ? digits : null;
}

/**
 * Chỉ gọi ở Server Component: hai biến này không có tiền tố NEXT_PUBLIC_.
 * Thiếu số thì nút tương ứng phải ẩn, không thay bằng số tạm.
 */
export function getShopContact(): ShopContact {
  const phone = toDigits(process.env.HOMESTORE_SHOP_PHONE);
  const zalo = toDigits(process.env.HOMESTORE_SHOP_ZALO);

  return {
    callHref: phone ? `tel:${phone}` : null,
    zaloHref: zalo ? `https://zalo.me/${zalo}` : null,
  };
}
