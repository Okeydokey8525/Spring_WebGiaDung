import React from 'react';
import Link from 'next/link';
import type { PublicProductSummary } from '../model/public-product';
import type { CatalogItem, MediaVariantKey } from '../model/catalog-item';
import { ProductMediaPlaceholder } from './product-media-placeholder';
import { formatPriceRange, formatVND } from '@/lib/format-currency';
import { WishlistButton } from '@/features/wishlist/components/wishlist-button';

export type ProductCardItem = PublicProductSummary | CatalogItem;

export interface ProductCardProps {
  item: ProductCardItem;
  headingLevel?: 2 | 3;
  mediaVariant?: MediaVariantKey;
}

function isPublicProductSummary(
  item: ProductCardItem
): item is PublicProductSummary {
  return typeof (item as PublicProductSummary).category === 'object';
}

export function ProductCard({
  item,
  headingLevel = 2,
  mediaVariant = 'neutral',
}: ProductCardProps) {
  const productUrl = `/products/${item.slug}`;
  const Heading = headingLevel === 3 ? 'h3' : 'h2';

  const isPublic = isPublicProductSummary(item);
  const categoryName = isPublic
    ? item.category?.name
    : item.categoryLabel;

  const brandName = isPublic
    ? item.brand?.name
    : undefined;

  const thumbnailUrl = isPublic ? item.thumbnail?.url : undefined;
  const thumbnailAlt = isPublic ? item.thumbnail?.altText : undefined;
  const priceRange = isPublic ? item.priceRange : null;
  const inStock = isPublic ? item.inStock : true;

  const variant =
    mediaVariant !== 'neutral'
      ? mediaVariant
      : !isPublic && item.mediaVariant
        ? item.mediaVariant
        : 'neutral';

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-subtle)] transition-[transform,border-color,box-shadow] hover:-translate-y-0.5 hover:border-[var(--color-brand)] hover:shadow-[var(--shadow-elevated)] motion-reduce:transform-none">
      <div className="relative block aspect-[4/5] overflow-hidden bg-[var(--color-surface-subtle)]">
        <Link
          href={productUrl}
          className="relative block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-focus-ring)]"
          aria-label={`Xem ${item.name}`}
        >
          {thumbnailUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbnailUrl}
              alt={thumbnailAlt || item.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none"
              loading="lazy"
            />
          ) : (
            <ProductMediaPlaceholder
              variant={variant}
              className="transition-transform duration-300 group-hover:scale-[1.015] motion-reduce:transform-none"
            />
          )}

          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {categoryName && (
              <span className="rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-white/90 px-3 py-1 text-xs font-semibold text-[var(--color-brand-hover)] backdrop-blur">
                {categoryName}
              </span>
            )}
            {brandName && (
              <span className="rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-brand-soft)]/90 px-2.5 py-1 text-xs font-medium text-[var(--color-brand)] backdrop-blur">
                {brandName}
              </span>
            )}
          </div>

          {inStock === false && (
            <div className="absolute bottom-3 left-3">
              <span className="rounded-[var(--radius-pill)] bg-rose-600/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm backdrop-blur">
                Tạm hết hàng
              </span>
            </div>
          )}
        </Link>

        {/* Wishlist Heart Button */}
        <div className="absolute right-3 top-3 z-10">
          <WishlistButton
            item={{
              id: item.id,
              slug: item.slug,
              name: item.name,
              thumbnailUrl,
              priceRange: priceRange ? { minPrice: priceRange.minPrice, maxPrice: priceRange.maxPrice } : null,
              inStock,
              categoryName,
            }}
            size="sm"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <Heading className="text-base font-semibold leading-6 text-[var(--color-primary)]">
          <Link
            href={productUrl}
            className="rounded-sm underline-offset-4 hover:text-[var(--color-brand-hover)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
          >
            {item.name}
          </Link>
        </Heading>

        {item.shortDescription && (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--color-muted)]">
            {item.shortDescription}
          </p>
        )}

        <div className="mt-auto pt-4">
          {priceRange ? (
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-base font-bold text-[var(--color-brand-hover)]">
                {formatPriceRange(priceRange)}
              </span>
              {priceRange.minCompareAtPrice &&
                priceRange.minCompareAtPrice > priceRange.minPrice && (
                  <span className="text-xs text-[var(--color-muted)] line-through">
                    {formatVND(priceRange.minCompareAtPrice)}
                  </span>
                )}
            </div>
          ) : (
            <span className="text-sm font-semibold text-[var(--color-brand)]">
              Xem chi tiết →
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
