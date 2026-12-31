'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BasketIcon, CheckIcon } from '@/components/layout/site-icons';
import type {
  PublicProductDetail,
  PublicProductVariant,
} from '@/features/catalog/model/public-product';
import { buyNowHref } from '@/features/checkout/model/buy-now';
import { useOrderingOpen } from '@/features/shop/context/ordering-context';
import { cn } from '@/lib/utils/cn';
import { useCart } from '../context/cart-context';
import { flyToCart } from '../fly-to-cart';
import { KindPicker } from './kind-picker';

type Action = 'cart' | 'buy';

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2';
const cartButton = `grid h-[50px] w-[50px] shrink-0 max-[379px]:w-11 place-items-center rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] bg-white text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] aria-disabled:opacity-60 ${focusRing}`;
const buyButton = `h-[50px] min-w-0 flex-1 whitespace-nowrap rounded-[var(--radius-control)] bg-[var(--color-price)] px-0.5 font-bold max-[379px]:text-[15px] text-white hover:bg-[#9d1a35] aria-disabled:opacity-60 ${focusRing}`;
export const seeButton = `inline-flex h-[50px] w-full items-center justify-center rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] px-3.5 font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] ${focusRing}`;

/** Danh sách món không kèm từng loại, nên lúc bấm mới hỏi API: vừa có các loại, vừa biết còn hàng thật không. */
async function findKinds(slug: string): Promise<PublicProductDetail> {
  const response = await fetch(
    `/api/backend/v1/products/${encodeURIComponent(slug)}`,
    { headers: { Accept: 'application/json' }, cache: 'no-store' }
  );
  if (!response.ok)
    throw new Error('Món này không còn bán. Tải lại trang để xem hàng mới.');
  const product = (await response.json()) as PublicProductDetail;
  if (!product.variants?.some(({ inStock, price }) => inStock && price > 0))
    throw new Error('Món này vừa hết hàng.');
  return product;
}

/**
 * Nút giỏ hàng và nút Mua ngay. Món có nhiều loại thì hỏi loại trước.
 * Ảnh bay vào giỏ lấy từ phần tử `data-anh-mon` trong khung `data-mon` gần nhất.
 */
export function BuyButtons({
  slug,
  productName,
  variantIds,
  detailsHref,
  className,
}: {
  slug: string;
  productName: string;
  variantIds?: number[];
  detailsHref?: string;
  className?: string;
}) {
  const router = useRouter();
  const { addToCart } = useCart();
  const isOrderingOpen = useOrderingOpen();
  const box = useRef<HTMLDivElement>(null);
  const isRunning = useRef(false);
  const resetTimer = useRef<number | undefined>(undefined);
  const [isBusy, setIsBusy] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<{
    product: PublicProductDetail;
    action: Action;
  } | null>(null);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  const finish = async (variant: PublicProductVariant, action: Action) => {
    if (action === 'buy') {
      router.push(buyNowHref(variant.id, 1));
      return;
    }
    await addToCart(variant.id);
    void flyToCart(
      box.current?.closest('[data-mon]')?.querySelector('[data-anh-mon]')
    );
    setIsAdded(true);
    window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setIsAdded(false), 2500);
  };

  /** Mạng chậm mà bấm liền mấy cái thì chỉ tính một lần. */
  const run = async (work: () => Promise<void>) => {
    if (isRunning.current) return;
    isRunning.current = true;
    setIsBusy(true);
    setError(null);
    try {
      await work();
    } catch (cause) {
      setError(
        cause instanceof TypeError || !(cause instanceof Error)
          ? 'Mạng đang chậm, bấm lại giúp shop.'
          : cause.message
      );
    }
    isRunning.current = false;
    setIsBusy(false);
  };

  const start = (action: Action) =>
    run(async () => {
      const product = await findKinds(slug);
      const all = product.variants ?? [];
      const variants = variantIds?.length
        ? variantIds.flatMap((id) => all.filter((variant) => variant.id === id))
        : all;
      if (!variants.some(({ inStock, price }) => inStock && price > 0)) {
        throw new Error('Loại đang lọc vừa hết hàng. Tải lại để chọn loại khác.');
      }
      if (variants.length > 1) setAsking({ product: { ...product, variants }, action });
      else await finish(variants[0], action);
    });

  if (!isOrderingOpen)
    return (
      <Link
        href={detailsHref ?? `/products/${slug}`}
        aria-label={`Xem ${productName}`}
        className={cn(seeButton, className)}
      >
        Xem
      </Link>
    );

  return (
    <div ref={box} className={className}>
      <div className="flex gap-2 max-[379px]:gap-1.5">
        <button
          type="button"
          onClick={() => start('cart')}
          aria-label={`Thêm ${productName} vào giỏ`}
          aria-disabled={isBusy}
          className={cartButton}
        >
          {isAdded ? (
            <CheckIcon width={26} height={26} />
          ) : (
            <BasketIcon width={26} height={26} />
          )}
        </button>
        <button
          type="button"
          onClick={() => start('buy')}
          aria-label={`Mua ngay ${productName}`}
          aria-disabled={isBusy}
          className={buyButton}
        >
          Mua ngay
        </button>
      </div>
      <p
        role="status"
        className="mt-2 text-[15px] text-[var(--color-price)] empty:hidden"
      >
        {error}
      </p>
      <p role="status" className="sr-only">
        {isAdded && `Đã thêm ${productName} vào giỏ`}
      </p>
      {asking && (
        <KindPicker
          product={asking.product}
          title={
            asking.action === 'buy' ? 'Mua loại nào?' : 'Thêm loại nào vào giỏ?'
          }
          onPick={(variant) => {
            const { action } = asking;
            setAsking(null);
            run(() => finish(variant, action));
          }}
          onClose={() => setAsking(null)}
        />
      )}
    </div>
  );
}
