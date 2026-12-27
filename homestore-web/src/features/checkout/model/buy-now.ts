import type { BuyNow } from '@/features/order/model/order';

export const MAX_QUANTITY = 99;

/** Trang thanh toán chỉ một món, giỏ hàng để nguyên. */
export const buyNowHref = (variantId: number, quantity: number) =>
  `/checkout?mua=${variantId}&sl=${quantity}`;

/** Đọc lại đường dẫn trên; thiếu hoặc sai mã thì là thanh toán giỏ hàng. */
export function readBuyNow(params: {
  [key: string]: string | string[] | undefined;
}): BuyNow | undefined {
  const variantId = Number(params.mua);
  if (!Number.isSafeInteger(variantId) || variantId <= 0) return undefined;
  const quantity = Math.trunc(Number(params.sl)) || 1;
  return {
    variantId,
    quantity: Math.min(MAX_QUANTITY, Math.max(1, quantity)),
  };
}
