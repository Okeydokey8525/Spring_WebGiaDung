'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { PublicProductDetail } from '@/features/catalog/model/public-product';
import { useOrderingOpen } from '@/features/shop/context/ordering-context';
import { cn } from '@/lib/utils/cn';
import { useCart } from '../context/cart-context';

type AddState = 'idle' | 'adding' | 'added';

/** Danh sách món không kèm mã phân loại, nên lúc bấm mới hỏi API: vừa có mã, vừa biết còn hàng thật không. */
async function findOnlyVariantId(slug: string): Promise<number> {
  const response = await fetch(
    `/api/backend/v1/products/${encodeURIComponent(slug)}`,
    {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    }
  );
  if (!response.ok)
    throw new Error('Món này không còn bán. Tải lại trang để xem hàng mới.');

  const product = (await response.json()) as PublicProductDetail;
  const variant = product.variants?.[0];
  if (!variant?.inStock) throw new Error('Món này vừa hết hàng.');
  return variant.id;
}

/** Shop không nhận đơn trên web thì chỗ nút Thêm là nút Xem. */
export function QuickAddButton({
  slug,
  productName,
  className,
}: {
  slug: string;
  productName: string;
  className?: string;
}) {
  const { addToCart } = useCart();
  const isOrderingOpen = useOrderingOpen();
  const [state, setState] = useState<AddState>('idle');
  const [error, setError] = useState<string | null>(null);
  const resetTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  const handleClick = async () => {
    if (state === 'adding') return;
    window.clearTimeout(resetTimer.current);
    setState('adding');
    setError(null);
    try {
      await addToCart(await findOnlyVariantId(slug));
      setState('added');
      resetTimer.current = window.setTimeout(() => setState('idle'), 2500);
    } catch (cause) {
      setState('idle');
      setError(
        cause instanceof TypeError || !(cause instanceof Error)
          ? 'Mạng đang chậm, bấm Thêm lại giúp shop.'
          : cause.message
      );
    }
  };

  if (!isOrderingOpen)
    return (
      <Link
        href={`/products/${slug}`}
        aria-label={`Xem ${productName}`}
        className={cn(
          'inline-flex min-h-12 items-center justify-center rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] px-3.5 font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]',
          className
        )}
      >
        Xem
      </Link>
    );

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={`Thêm ${productName} vào giỏ`}
        aria-disabled={state === 'adding'}
        className={cn(
          'min-h-12 min-w-[82px] rounded-[var(--radius-control)] bg-[var(--color-brand)] px-3.5 font-bold text-white hover:bg-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2 aria-disabled:opacity-70',
          className
        )}
      >
        {state === 'added' ? 'Đã thêm' : 'Thêm'}
      </button>
      <p
        role="status"
        className="col-span-full text-[15px] text-[var(--color-price)] empty:hidden"
      >
        {error}
        {state === 'added' && (
          <span className="sr-only">Đã thêm {productName} vào giỏ</span>
        )}
      </p>
    </>
  );
}
