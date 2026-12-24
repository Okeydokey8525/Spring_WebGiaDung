import React from 'react';
import Link from 'next/link';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import { QuickAddButton } from '@/features/cart/components/quick-add-button';
import type { PublicProductSummary } from '@/features/catalog/model/public-product';
import { DiscountTag } from '@/features/promotions/components/discount-tag';
import { lastDay } from '@/features/promotions/model/promotion';
import { formatStartingPrice, formatVND } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';
import { cn } from '@/lib/utils/cn';

const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]';

/** Nền hồng, xanh xen kẽ như ô đan, đúng cả khi xếp 2 cột lẫn 4 cột. */
const pinkPositions = new Set([0, 2, 5, 7]);

export function GoodsCard({
  product,
  position,
  headingLevel: Heading = 'h2',
}: {
  product: PublicProductSummary;
  position: number;
  headingLevel?: 'h2' | 'h3';
}) {
  const href = `/products/${product.slug}`;
  const range = product.priceRange;
  const isSoldOut = product.inStock === false;
  const canAdd =
    !isSoldOut && !product.hasVariants && Boolean(range && range.minPrice > 0);

  return (
    <article className="group/mon flex h-full flex-col">
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className={cn(
          'relative grid aspect-square place-items-center overflow-hidden rounded-[var(--radius-surface)]',
          pinkPositions.has(position % 8)
            ? 'bg-[var(--color-accent-warm)]'
            : 'bg-[var(--color-brand-soft)]'
        )}
      >
        {product.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={pictureAt(product.thumbnail.url, 600)}
            alt=""
            width={300}
            height={300}
            loading={position < 4 ? 'eager' : 'lazy'}
            decoding="async"
            className={cn(
              'h-full w-full object-cover',
              isSoldOut && 'opacity-60'
            )}
          />
        ) : (
          <GoodsArt
            name={pickGoodsArt(product.name, product.category?.name)}
            className={cn(
              'h-[70%] w-[70%] transition-transform duration-200 group-hover/mon:-translate-y-1.5',
              isSoldOut && 'opacity-50'
            )}
          />
        )}
        <DiscountTag
          percent={range?.discountPercent}
          isUpTo={product.hasVariants}
          className="absolute left-2 top-2 text-[15px]"
        />
        {isSoldOut && (
          <span className="absolute inset-x-0 bottom-0 bg-[var(--color-brand-hover)] py-1.5 text-center text-[15px] font-bold text-white">
            Tạm hết hàng
          </span>
        )}
      </Link>

      <Heading className="mt-2.5">
        <Link
          href={href}
          className={`line-clamp-2 rounded-sm text-[17px] font-medium leading-[1.3] hover:underline ${focusRing}`}
        >
          {product.name}
        </Link>
      </Heading>

      <div className="mb-3 mt-1">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-editorial text-[25px] font-bold leading-[1.1] text-[var(--color-price)]">
            {formatStartingPrice(range)}
          </span>
          {range?.minCompareAtPrice &&
          range.minCompareAtPrice > range.minPrice ? (
            <s className="text-[15px] text-[var(--color-muted)]">
              <span className="sr-only">Giá cũ </span>
              {formatVND(range.minCompareAtPrice)}
            </s>
          ) : null}
        </p>
        {range?.discountEndsOn && (
          <p className="text-[15px] font-medium">
            {lastDay(range.discountEndsOn)}
          </p>
        )}
      </div>

      <div className="mt-auto grid gap-2">
        {canAdd ? (
          <QuickAddButton
            slug={product.slug}
            productName={product.name}
            className="w-full"
          />
        ) : (
          <Link
            href={href}
            aria-label={`Xem ${product.name}`}
            className={`inline-flex min-h-12 items-center justify-center rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] px-3.5 font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] ${focusRing}`}
          >
            {!isSoldOut && product.hasVariants ? 'Chọn loại' : 'Xem'}
          </Link>
        )}
      </div>
    </article>
  );
}
