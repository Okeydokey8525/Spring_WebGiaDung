'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Cart } from '@/features/cart/model/cart';
import type { BuyNow } from '@/features/order/model/order';

/** Món mua thẳng, giá và số còn lại hỏi máy chủ. Không có `buyNow` thì không hỏi gì. */
export function useDirectItem(buyNow: BuyNow | undefined) {
  const [purchase, setPurchase] = useState<Cart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const variantId = buyNow?.variantId;
  const quantity = buyNow?.quantity;

  useEffect(() => {
    if (!variantId || !quantity) return;
    const stop = new AbortController();
    fetch(
      `/api/backend/v1/checkout/item?variantId=${variantId}&quantity=${quantity}`,
      {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: stop.signal,
      }
    )
      .then(async (response) => {
        if (response.ok) {
          setPurchase((await response.json()) as Cart);
          setError(null);
        } else {
          setPurchase(null);
          setError(
            response.status === 404
              ? 'Món này không còn bán.'
              : 'Chưa xem được món này. Tải lại trang giúp shop.'
          );
        }
      })
      .catch(() => {
        if (!stop.signal.aborted)
          setError('Mạng đang chậm. Tải lại trang giúp shop.');
      });
    return () => stop.abort();
  }, [variantId, quantity, attempt]);

  const refresh = useCallback(() => setAttempt((before) => before + 1), []);
  return { purchase, error, refresh };
}
