import React from 'react';
import Link from 'next/link';
import type { CartItem } from '@/features/cart/model/cart';
import { formatVND } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';
import { MAX_QUANTITY } from '../model/buy-now';

const stepButton =
  'h-12 text-2xl font-bold text-[var(--color-brand)] disabled:opacity-35 focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]';

/** Món khách vừa bấm Mua ngay, đứng đầu trang thanh toán để khách thấy mình đang mua gì. */
export function DirectItem({
  item,
  quantity,
  onQuantityChange,
}: {
  item: CartItem;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
}) {
  // Hàng cho đặt trước vẫn mua được khi kho về 0.
  const most =
    item.maxAvailableQuantity > 0
      ? Math.min(item.maxAvailableQuantity, MAX_QUANTITY)
      : MAX_QUANTITY;

  return (
    <section
      aria-label="Món đang mua"
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-6"
    >
      {item.thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={pictureAt(item.thumbnailUrl, 200)}
          alt=""
          width={92}
          height={92}
          className="h-[92px] w-[92px] shrink-0 rounded-[var(--radius-control)] object-cover"
        />
      )}
      <div className="min-w-0 flex-1 basis-40">
        <h2 className="break-words text-lg font-bold leading-snug">
          <Link
            href={`/products/${item.productSlug}?loai=${item.variantId}`}
            className="hover:underline"
          >
            {item.productName}
          </Link>
        </h2>
        {item.variantTitle !== item.productName && (
          <p className="text-[var(--color-muted)]">{item.variantTitle}</p>
        )}
        <p className="font-editorial text-[25px] font-bold leading-[1.1] text-[var(--color-price)]">
          {formatVND(item.unitPrice)}
        </p>
      </div>
      <div
        role="group"
        aria-label="Số lượng"
        className="grid grid-cols-[52px_52px_52px] items-center rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] text-center"
      >
        <button
          type="button"
          aria-label="Bớt một"
          disabled={quantity <= 1}
          onClick={() => onQuantityChange(quantity - 1)}
          className={stepButton}
        >
          −
        </button>
        <output aria-live="polite" className="text-lg font-bold">
          {quantity}
        </output>
        <button
          type="button"
          aria-label="Thêm một"
          disabled={quantity >= most}
          onClick={() => onQuantityChange(quantity + 1)}
          className={stepButton}
        >
          +
        </button>
      </div>
      {(!item.inStock || quantity > most) && (
        <p
          role="alert"
          className="basis-full font-medium text-[var(--color-price)]"
        >
          {item.inStock
            ? `Shop chỉ còn ${most} món này.`
            : 'Món này vừa hết hàng.'}
        </p>
      )}
    </section>
  );
}
