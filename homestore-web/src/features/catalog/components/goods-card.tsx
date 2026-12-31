import React from 'react';
import Link from 'next/link';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import { BuyButtons, seeButton } from '@/features/cart/components/buy-buttons';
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
  isWide = false,
  fromSearch = false,
}: {
  product: PublicProductSummary;
  position: number;
  headingLevel?: 'h2' | 'h3';
  /** Hàng chỉ có vài món nên thẻ rộng ra, ảnh bớt cao. */
  isWide?: boolean;
  fromSearch?: boolean;
}) {
  const variants = product.matchingVariantIds;
  const params = new URLSearchParams();
  if (variants?.[0]) params.set('loai', String(variants[0]));
  if (fromSearch) params.set('from', 'search');
  const href = `/products/${product.slug}${params.size ? '?' + params : ''}`;
  const range = product.priceRange;
  const isSoldOut = product.inStock === false;
  const canBuy = !isSoldOut && Boolean(range && range.minPrice > 0);

  return (
    <article
      data-mon
      className="group/mon relative flex h-full flex-col overflow-hidden rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-white"
    >
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className={cn(
          'relative grid place-items-center overflow-hidden',
          isWide ? 'aspect-square md:aspect-[4/3]' : 'aspect-square',
          pinkPositions.has(position % 8)
            ? 'bg-[var(--color-accent-warm)]'
            : 'bg-[var(--color-brand-soft)]'
        )}
      >
        {product.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            data-anh-mon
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
          <span
            data-anh-mon
            className={cn('h-[70%] w-[70%]', isSoldOut && 'opacity-50')}
          >
            <GoodsArt
              name={pickGoodsArt(product.name, product.category?.name)}
              className="h-full w-full"
            />
          </span>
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

      <Heading className="px-2.5 pt-2.5 lg:px-3 lg:pt-3">
        <Link
          href={href}
          className={`line-clamp-2 min-h-[2.6em] rounded-sm text-[17px] font-medium leading-[1.3] hover:underline ${focusRing}`}
        >
          {product.name}
        </Link>
      </Heading>

      <div className="mb-3 mt-1 px-2.5 lg:px-3">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-editorial text-[23px] font-bold leading-[1.1] text-[var(--color-price)] lg:text-[25px]">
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

      <div className="mt-auto px-2.5 pb-2.5 max-[379px]:px-1.5 max-[379px]:pb-1.5 lg:px-3 lg:pb-3">
        {canBuy ? (
          <BuyButtons slug={product.slug} productName={product.name} variantIds={variants} detailsHref={href} />
        ) : (
          <Link
            href={href}
            aria-label={`Xem ${product.name}`}
            className={seeButton}
          >
            Xem
          </Link>
        )}
      </div>
    </article>
  );
}
